"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import {
  Send,
  Crown,
  ShieldCheck,
  Reply,
  Trash2,
  X,
  RefreshCw,
  Loader2,
  MessageSquare,
  Mic,
  Square,
  Bell,
  BellRing,
} from "lucide-react";

interface ChatMessageDTO {
  id: string;
  content: string;
  audioUrl: string | null;
  audioDurationSec: number | null;
  createdAt: string;
  author: {
    id: string;
    name: string;
    role: string;
  };
  replyTo: {
    id: string;
    content: string;
    authorName: string;
    authorRole: string;
  } | null;
}

function formatMsgTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function formatDuration(sec?: number | null): string {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function pickSupportedAudioMime(): string {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return "audio/webm";
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      // ignore
    }
  }
  return "";
}

function playPingSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch {
    // ignore autoplay restriction
  }
}

export function VipChatClient({
  currentUserId,
  currentUserRole,
}: {
  currentUserId: string;
  currentUserRole: string;
}) {
  const [messages, setMessages] = useState<ChatMessageDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<ChatMessageDTO | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Notifications navigateur
  const [notifPermission, setNotifPermission] = useState<string>("default");

  // Enregistrement vocal
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordStartRef = useRef<number>(0);
  const cancelRecordingRef = useRef<boolean>(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastSeenIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPermission(Notification.permission);
    }
  }, []);

  async function enableBrowserNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setError("Votre navigateur ne prend pas en charge les alertes push.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
  }

  const fetchMessages = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const res = await fetch("/api/vip-chat", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const list: ChatMessageDTO[] = data.messages || [];
          const newest = list[list.length - 1];

          if (
            newest &&
            lastSeenIdRef.current &&
            newest.id !== lastSeenIdRef.current &&
            newest.author.id !== currentUserId
          ) {
            playPingSound();
            if (
              typeof window !== "undefined" &&
              "Notification" in window &&
              Notification.permission === "granted" &&
              document.hidden
            ) {
              new Notification(
                `LMG 27 Chat VIP — ${
                  newest.author.role === "ADMIN"
                    ? "Admin LMG 27"
                    : newest.author.name
                }`,
                {
                  body: newest.audioUrl
                    ? "🎙️ Nouveau message vocal"
                    : newest.content.slice(0, 100),
                  icon: "/images/lmg27-jersey.jpg",
                }
              );
            }
          }

          if (newest && newest.id !== lastSeenIdRef.current) {
            lastSeenIdRef.current = newest.id;
            setTimeout(() => {
              bottomRef.current?.scrollIntoView({ behavior: "smooth" });
            }, 80);
          }

          setMessages(list);
        }
      } catch {
        // ignore transient network errors
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [currentUserId]
  );

  useEffect(() => {
    fetchMessages(false);
    const interval = setInterval(() => fetchMessages(false), 4000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  async function handleSendText(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/vip-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: trimmed,
          replyToId: replyTo?.id || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de l'envoi.");
      } else {
        setText("");
        setReplyTo(null);
        lastSeenIdRef.current = data.message.id;
        setMessages((prev) => [...prev, data.message]);
        setTimeout(() => {
          bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 60);
      }
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSending(false);
    }
  }

  async function startRecording() {
    setError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setError("Votre navigateur ne permet pas l'enregistrement vocal.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickSupportedAudioMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      cancelRecordingRef.current = false;
      recordStartRef.current = Date.now();
      setRecordSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recordTimerRef.current) {
          clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setRecording(false);

        if (cancelRecordingRef.current) {
          audioChunksRef.current = [];
          return;
        }

        const durationSec = Math.max(
          1,
          Math.round((Date.now() - recordStartRef.current) / 1000)
        );
        const finalMime = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: finalMime });
        if (blob.size < 300) {
          setError("Message vocal trop court.");
          return;
        }

        await sendVoiceBlob(blob, finalMime, durationSec);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError(
        "Accès au micro refusé. Autorisez le microphone dans votre navigateur."
      );
    }
  }

  function stopAndSendRecording() {
    cancelRecordingRef.current = false;
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
  }

  function cancelRecording() {
    cancelRecordingRef.current = true;
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
  }

  async function sendVoiceBlob(
    blob: Blob,
    mimeType: string,
    durationSec: number
  ) {
    setSending(true);
    setError(null);
    try {
      const ext = mimeType.includes("mp4") ? "m4a" : "webm";
      const file = new File([blob], `vocal-${Date.now()}.${ext}`, {
        type: mimeType,
      });
      const fd = new FormData();
      fd.append("audio", file);
      fd.append("durationSec", String(durationSec));
      if (text.trim()) fd.append("content", text.trim());
      if (replyTo?.id) fd.append("replyToId", replyTo.id);

      const res = await fetch("/api/vip-chat", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur d'envoi du message vocal.");
      } else {
        setText("");
        setReplyTo(null);
        lastSeenIdRef.current = data.message.id;
        setMessages((prev) => [...prev, data.message]);
        setTimeout(() => {
          bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 60);
      }
    } catch {
      setError("Erreur réseau lors de l'envoi du vocal.");
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Supprimer ce message du Chat VIP ?")) return;
    const res = await fetch(`/api/vip-chat?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  }

  const isAdmin = currentUserRole === "ADMIN";

  return (
    <div className="stadium-card-vip rounded-3xl overflow-hidden flex flex-col h-[72vh] min-h-[520px] max-h-[780px]">
      {/* Barre supérieure du salon */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-vip-400/20 bg-stadium-950/90 px-4 sm:px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <p className="text-xs sm:text-sm font-bold text-white">
            Salon Privé LMG 27 ·{" "}
            <span className="text-vip-300">Texte &amp; Vocaux</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {notifPermission !== "granted" ? (
            <button
              type="button"
              onClick={enableBrowserNotifications}
              className="inline-flex items-center gap-1.5 rounded-xl border border-vip-400/40 bg-vip-400/15 px-3 py-1.5 text-xs font-bold text-vip-300 hover:bg-vip-400/25 transition"
            >
              <Bell className="h-3.5 w-3.5" />
              Activer alertes
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
              <BellRing className="h-3.5 w-3.5" />
              Alertes actives
            </span>
          )}
          <button
            onClick={() => fetchMessages(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white transition"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Actualiser</span>
          </button>
        </div>
      </div>

      {/* Fil des messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-vip-400" />
            <p className="text-sm">Chargement du Chat VIP...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-2 text-slate-400 px-4">
            <MessageSquare className="h-10 w-10 text-vip-400/60" />
            <p className="font-display text-2xl font-extrabold uppercase text-white">
              Bienvenue dans le Chat Privé VIP
            </p>
            <p className="text-xs sm:text-sm max-w-md">
              Envoyez un message texte ou un message vocal (🎙️) — tous les
              abonnés VIP reçoivent une notification et peuvent répondre en
              direct.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.author.id === currentUserId;
            const authorIsAdmin = m.author.role === "ADMIN";
            const canDelete = isAdmin || isMine;

            return (
              <div
                key={m.id}
                className={`flex flex-col ${
                  isMine ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] sm:max-w-[75%] rounded-2xl px-4 py-3 space-y-2 ${
                    authorIsAdmin
                      ? "border border-vip-400/50 bg-gradient-to-br from-vip-400/20 to-stadium-850 shadow-glow-vip"
                      : isMine
                        ? "border border-albiceleste-400/40 bg-albiceleste-600/25"
                        : "border border-white/10 bg-stadium-850/90"
                  }`}
                >
                  {/* En-tête auteur */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      {authorIsAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-vip-400 px-2 py-0.5 text-[10px] font-extrabold uppercase text-stadium-950">
                          <ShieldCheck className="h-3 w-3" />
                          Admin LMG 27
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-albiceleste-500/20 border border-albiceleste-400/35 px-2 py-0.5 text-[10px] font-extrabold uppercase text-albiceleste-300">
                          <Crown className="h-3 w-3 text-vip-400" />
                          VIP
                        </span>
                      )}
                      <span className="text-xs font-bold text-white">
                        {m.author.name}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {formatMsgTime(m.createdAt)}
                    </span>
                  </div>

                  {/* Citation si réponse */}
                  {m.replyTo && (
                    <div className="rounded-xl border-l-2 border-albiceleste-400 bg-stadium-950/70 px-3 py-1.5 text-xs">
                      <p className="font-bold text-albiceleste-300 text-[11px]">
                        En réponse à {m.replyTo.authorName}
                      </p>
                      <p className="text-slate-400 line-clamp-2">
                        {m.replyTo.content}
                      </p>
                    </div>
                  )}

                  {/* Lecteur Message Vocal */}
                  {m.audioUrl && (
                    <div className="rounded-xl border border-white/10 bg-stadium-950/80 p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-albiceleste-300">
                        <span className="inline-flex items-center gap-1">
                          <Mic className="h-3.5 w-3.5 text-vip-400" />
                          Message vocal
                        </span>
                        {m.audioDurationSec ? (
                          <span className="font-mono text-slate-400">
                            {formatDuration(m.audioDurationSec)}
                          </span>
                        ) : null}
                      </div>
                      <audio
                        controls
                        preload="metadata"
                        src={m.audioUrl}
                        className="w-full min-w-[210px] sm:min-w-[260px] h-9"
                      />
                    </div>
                  )}

                  {/* Texte */}
                  {m.content && (
                    <p className="text-sm text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                      {m.content}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setReplyTo(m)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-albiceleste-300 transition"
                    >
                      <Reply className="h-3 w-3" />
                      Répondre
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(m.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-rose-300 transition"
                      >
                        <Trash2 className="h-3 w-3" />
                        Supprimer
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Zone de saisie + Enregistreur Vocal */}
      <form
        onSubmit={handleSendText}
        className="border-t border-white/10 bg-stadium-950/90 p-3.5 sm:p-4 space-y-2.5"
      >
        {error && (
          <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200">
            {error}
          </div>
        )}

        {replyTo && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-albiceleste-400/35 bg-albiceleste-500/10 px-3.5 py-2 text-xs">
            <div className="min-w-0">
              <p className="font-bold text-albiceleste-300">
                Répondre à {replyTo.author.name}
              </p>
              <p className="text-slate-300 truncate">
                {replyTo.content || "🎙️ Message vocal"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="text-slate-400 hover:text-white shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {recording ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-400/45 bg-rose-500/15 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="h-3 w-3 rounded-full bg-rose-500 animate-pulse" />
              <span className="text-sm font-extrabold text-white">
                Enregistrement vocal...
              </span>
              <span className="font-mono text-sm font-bold text-rose-200">
                {formatDuration(recordSeconds)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cancelRecording}
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={stopAndSendRecording}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-stadium-950 hover:bg-emerald-400 transition"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Envoyer le vocal
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={startRecording}
              disabled={sending}
              title="Enregistrer un message vocal"
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-albiceleste-400/35 bg-albiceleste-500/15 text-albiceleste-300 hover:bg-albiceleste-500/25 disabled:opacity-50 transition shrink-0"
            >
              <Mic className="h-5 w-5" />
            </button>

            <textarea
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendText(e);
                }
              }}
              placeholder={
                isAdmin
                  ? "Écrire aux membres VIP (ou cliquer sur 🎙️ pour un vocal)..."
                  : "Écrire un message ou cliquer sur 🎙️ pour un vocal..."
              }
              maxLength={1000}
              className="flex-1 resize-none rounded-2xl border border-white/15 bg-stadium-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-vip-400 focus:outline-none"
            />

            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-vip-300 to-vip-500 px-4 sm:px-5 text-sm font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 disabled:opacity-50 transition shrink-0"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Envoyer</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

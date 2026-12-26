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
} from "lucide-react";

interface ChatMessageDTO {
  id: string;
  content: string;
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

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastCountRef = useRef<number>(0);

  const fetchMessages = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetch("/api/vip-chat", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const list: ChatMessageDTO[] = data.messages || [];
        setMessages(list);
        if (list.length > lastCountRef.current) {
          setTimeout(() => {
            bottomRef.current?.scrollIntoView({ behavior: "smooth" });
          }, 80);
        }
        lastCountRef.current = list.length;
      }
    } catch {
      // ignore transient network errors during polling
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMessages(false);
    const interval = setInterval(() => fetchMessages(false), 4000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  async function handleSend(e: React.FormEvent) {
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
        setMessages((prev) => {
          const next = [...prev, data.message];
          lastCountRef.current = next.length;
          return next;
        });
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
    <div className="stadium-card-vip rounded-3xl overflow-hidden flex flex-col h-[70vh] min-h-[500px] max-h-[760px]">
      {/* Barre supérieure du salon */}
      <div className="flex items-center justify-between gap-3 border-b border-vip-400/20 bg-stadium-950/90 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <p className="text-sm font-bold text-white">
            Salon Privé LMG 27 ·{" "}
            <span className="text-vip-300">VIP &amp; Admin en direct</span>
          </p>
        </div>
        <button
          onClick={() => fetchMessages(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white transition"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          Actualiser
        </button>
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
              Posez vos questions sur les tickets du jour, la gestion de mise ou
              les codes 1xBet — l&apos;équipe LMG 27 vous répond directement ici.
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
                  className={`max-w-[88%] sm:max-w-[75%] rounded-2xl px-4 py-3 space-y-1.5 ${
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

                  {/* Citation si réponse à un message */}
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

                  {/* Contenu du message */}
                  <p className="text-sm text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                    {m.content}
                  </p>

                  {/* Actions discrètes (Répondre / Supprimer) */}
                  <div className="flex items-center justify-end gap-2 pt-1">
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

      {/* Zone de saisie */}
      <form
        onSubmit={handleSend}
        className="border-t border-white/10 bg-stadium-950/90 p-4 space-y-2.5"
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
              <p className="text-slate-300 truncate">{replyTo.content}</p>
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

        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            placeholder={
              isAdmin
                ? "Écrire une réponse ou une annonce aux membres VIP..."
                : "Écrire votre message dans le Chat VIP (Entrée pour envoyer)..."
            }
            maxLength={1000}
            className="flex-1 resize-none rounded-2xl border border-white/15 bg-stadium-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-vip-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-vip-300 to-vip-500 px-5 text-sm font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 disabled:opacity-50 transition shrink-0"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Envoyer</span>
          </button>
        </div>
      </form>
    </div>
  );
}

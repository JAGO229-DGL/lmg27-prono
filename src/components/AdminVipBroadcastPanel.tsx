"use client";

import { useEffect, useState, useRef } from "react";
import {
  Megaphone,
  Mic,
  Square,
  Send,
  Trash2,
  Loader2,
  Crown,
  Smartphone,
  CheckCircle2,
} from "lucide-react";

function pickAudioMime(): string {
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

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function AdminVipBroadcastPanel({
  onSent,
}: {
  onSent?: () => void;
}) {
  const [activeVipCount, setActiveVipCount] = useState<number | null>(null);
  const [subscribedDevices, setSubscribedDevices] = useState<number | null>(null);

  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Enregistrement vocal
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    fetch("/api/admin/vip-broadcast", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setActiveVipCount(d.activeVipCount ?? 0);
          setSubscribedDevices(d.subscribedDevices ?? 0);
        }
      })
      .catch(() => {});

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    };
  }, [audioPreviewUrl]);

  async function startRecording() {
    setFeedback(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setFeedback({
        type: "err",
        text: "Le micro n'est pas disponible sur ce navigateur.",
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickAudioMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      mediaRecorderRef.current = recorder;
      startTimeRef.current = Date.now();
      setRecordSeconds(0);
      setRecording(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setRecording(false);
        const dur = Math.max(
          1,
          Math.round((Date.now() - startTimeRef.current) / 1000)
        );
        const finalType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalType });
        if (blob.size > 0) {
          if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
          setAudioBlob(blob);
          setAudioDuration(dur);
          setAudioPreviewUrl(URL.createObjectURL(blob));
        }
      };

      recorder.start();
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setRecordSeconds(elapsed);
        if (elapsed >= 180) {
          recorder.stop();
        }
      }, 300);
    } catch {
      setFeedback({
        type: "err",
        text: "Autorisez l'accès au micro pour enregistrer un message vocal.",
      });
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
    }
  }

  function clearAudio() {
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioBlob(null);
    setAudioPreviewUrl(null);
    setAudioDuration(0);
  }

  async function handleBroadcast(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() && !audioBlob) {
      setFeedback({
        type: "err",
        text: "Écrivez un message ou enregistrez un vocal avant d'envoyer.",
      });
      return;
    }

    setSending(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("content", content.trim());
      if (audioBlob) {
        const ext = audioBlob.type.includes("mp4")
          ? "m4a"
          : audioBlob.type.includes("ogg")
            ? "ogg"
            : "webm";
        fd.append("audio", audioBlob, `annonce-vip.${ext}`);
        fd.append("durationSec", String(audioDuration || 1));
      }

      const res = await fetch("/api/admin/vip-broadcast", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error || "Erreur lors de l'envoi.",
        });
      } else {
        setContent("");
        clearAudio();
        setActiveVipCount(data.activeVipCount ?? activeVipCount);
        setSubscribedDevices(data.subscribedDeviceCount ?? subscribedDevices);
        setFeedback({
          type: "ok",
          text: `Message envoyé à tous les VIP (${data.activeVipCount ?? 0} abonné(s) actif(s) · ${data.sent ?? 0} notification(s) Push envoyée(s) sur téléphone) !`,
        });
        onSent?.();
      }
    } catch {
      setFeedback({ type: "err", text: "Erreur réseau lors de l'envoi." });
    } finally {
      setSending(false);
    }
  }

  return (
    <form
      onSubmit={handleBroadcast}
      className="stadium-card-vip rounded-3xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-white flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-vip-400" />
            Envoyer à tous les abonnés VIP
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            Un seul clic envoie votre message (texte et/ou vocal 🎤) dans le Chat VIP + déclenche une alerte Push sur l&apos;écran verrouillé de tous vos VIP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1 rounded-full bg-vip-400/20 border border-vip-400/40 px-3 py-1 text-vip-200">
            <Crown className="h-3.5 w-3.5" />
            {activeVipCount ?? "—"} VIP actif(s)
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-emerald-300">
            <Smartphone className="h-3.5 w-3.5" />
            {subscribedDevices ?? "—"} téléphone(s) Push
          </span>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
            feedback.type === "ok"
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
              : "border-rose-400/40 bg-rose-500/15 text-rose-200"
          }`}
        >
          {feedback.type === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <textarea
        rows={3}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Écrivez votre message pour tous vos abonnés VIP (ex: Nouveaux tickets VIP du soir en ligne, jouez vite avant 18h !)"
        className="w-full rounded-2xl border border-white/15 bg-stadium-950/90 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-vip-400 focus:outline-none"
      />

      {/* Zone enregistrement vocal */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-stadium-950/75 px-4 py-3">
        {recording ? (
          <div className="flex items-center justify-between w-full gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" />
              Enregistrement vocal en cours… {formatSec(recordSeconds)}
            </div>
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-400 transition"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Arrêter
            </button>
          </div>
        ) : audioPreviewUrl ? (
          <div className="flex flex-wrap items-center justify-between w-full gap-3">
            <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
              <span className="rounded-lg bg-vip-400/20 px-2 py-1 text-[11px] font-bold text-vip-300">
                🎤 Vocal ({formatSec(audioDuration)})
              </span>
              <audio controls src={audioPreviewUrl} className="h-8 flex-1" />
            </div>
            <button
              type="button"
              onClick={clearAudio}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer le vocal
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between w-full gap-3">
            <p className="text-xs text-slate-400">
              Optionnel : ajoutez un message vocal à votre annonce VIP.
            </p>
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-1.5 rounded-xl border border-albiceleste-400/40 bg-albiceleste-500/15 px-3.5 py-2 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-500/25 transition"
            >
              <Mic className="h-3.5 w-3.5" />
              Enregistrer un vocal 🎤
            </button>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={sending || recording || (!content.trim() && !audioBlob)}
        className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-vip-300 via-vip-400 to-vip-500 py-3.5 text-sm font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 disabled:opacity-50 transition"
      >
        {sending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Envoi en cours à tous les VIP…
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            📢 Envoyer à tous les abonnés VIP
          </>
        )}
      </button>
    </form>
  );
}

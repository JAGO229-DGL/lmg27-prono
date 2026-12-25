"use client";

import { useState } from "react";
import { Mail, X, Send, CheckCircle2, Loader2, Lock } from "lucide-react";

const SUBJECTS = [
  "Problème de paiement / activation",
  "Aide pour jouer un code coupon 1xBet",
  "Question sur les Matchs Uniques (1 000 FCFA)",
  "Question sur un Pass VIP",
  "Autre demande",
];

export function SupportWidget() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de l'envoi.");
      } else {
        setSent(true);
        setMessage("");
      }
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40">
      {/* Popup Support */}
      {open && (
        <div className="mb-3 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-3xl border border-albiceleste-400/35 bg-stadium-900 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-stadium-950 to-stadium-850 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-albiceleste-500/20 border border-albiceleste-400/40 text-albiceleste-300">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-xl font-extrabold uppercase text-white leading-none">
                  Support LMG 27
                </p>
                <p className="text-[11px] text-emerald-300 font-semibold mt-0.5">
                  Réponse rapide par email · 7j/7
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Fermer le support"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-5">
            {sent ? (
              <div className="py-4 text-center space-y-3">
                <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-400" />
                <p className="font-display text-2xl font-extrabold uppercase text-white">
                  Message envoyé !
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Notre équipe a bien reçu votre demande et vous répondra
                  rapidement à <strong className="text-white">{email}</strong>.
                </p>
                <button
                  onClick={() => {
                    setSent(false);
                    setOpen(false);
                  }}
                  className="rounded-xl bg-albiceleste-400 px-5 py-2 text-xs font-extrabold text-stadium-950 hover:bg-albiceleste-300 transition"
                >
                  Fermer
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                {error && (
                  <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Votre email (pour recevoir notre réponse)
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vous@exemple.com"
                    className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-albiceleste-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Sujet
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2.5 text-xs text-white focus:border-albiceleste-400 focus:outline-none"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Votre message
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Expliquez-nous comment vous aider..."
                    className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-albiceleste-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-vip-300 to-vip-500 py-2.5 text-xs font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 disabled:opacity-60 transition"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Envoyer au support
                </button>

                <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-slate-400 border-t border-white/5">
                  <Lock className="h-3 w-3 text-albiceleste-400" />
                  Réponse envoyée directement dans votre boîte mail.
                </p>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Bouton flottant Support Email */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Support Email"
        className="ml-auto flex items-center gap-2 rounded-full bg-gradient-to-r from-vip-400 to-vip-500 px-4 sm:px-5 py-3 text-xs sm:text-sm font-extrabold text-stadium-950 shadow-2xl shadow-vip-500/30 hover:brightness-105 active:scale-95 transition"
      >
        <Mail className="h-4 w-4" />
        <span>Support Email</span>
      </button>
    </div>
  );
}

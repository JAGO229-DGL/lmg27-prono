"use client";

import { X, Copy, Check, ShieldCheck } from "lucide-react";
import { useState } from "react";
import type { CouponDTO } from "./CouponCard";

export function CouponModal({
  coupon,
  onClose,
}: {
  coupon: CouponDTO;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    if (!coupon.bookmakerCode) return;
    try {
      await navigator.clipboard.writeText(coupon.bookmakerCode);
      setCopied(true);
      fetch("/api/presence/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "COUPON_COPY",
          couponTitle: coupon.title,
          couponCode: coupon.bookmakerCode,
          odds: coupon.odds,
          path: typeof window !== "undefined" ? window.location.pathname : "/coupons",
        }),
      }).catch(() => {});
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stadium-950/90 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-albiceleste-400/30 bg-stadium-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-stadium-900/95 px-5 py-4 backdrop-blur-md">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-albiceleste-300">
              {coupon.competition} · Cote {coupon.odds}
            </p>
            <h3 className="font-display text-2xl font-extrabold text-white">
              {coupon.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {coupon.hdImageUrl && (
            <div className="overflow-hidden rounded-2xl border border-albiceleste-400/25 bg-stadium-950">
              <img
                src={coupon.hdImageUrl}
                alt={coupon.title}
                className="w-full h-auto object-contain"
              />
            </div>
          )}

          {coupon.bookmakerCode && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-albiceleste-400/30 bg-albiceleste-500/10 px-4 py-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-albiceleste-300">
                  Code Coupon Bookmaker
                </p>
                <p className="font-mono text-lg font-extrabold tracking-widest text-white">
                  {coupon.bookmakerCode}
                </p>
              </div>
              <button
                onClick={copyCode}
                className="inline-flex items-center gap-2 rounded-xl bg-albiceleste-400 px-4 py-2 text-xs font-bold text-stadium-950 hover:bg-albiceleste-300 transition"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copié !
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copier le code
                  </>
                )}
              </button>
            </div>
          )}

          {coupon.note && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Note LMG 27
              </p>
              {coupon.note}
            </div>
          )}

          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Ticket officiel débloqué sur LMG 27 Prono.
          </p>
        </div>
      </div>
    </div>
  );
}

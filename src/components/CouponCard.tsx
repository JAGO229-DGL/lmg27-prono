"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Crown,
  Lock,
  Unlock,
  Clock,
  Maximize2,
  Copy,
  Check,
  Ticket,
  Sparkles,
  Building2,
  Camera,
} from "lucide-react";
import {
  COUPON_STATUS_META,
  formatFcfa,
  formatShortDateFr,
} from "@/lib/plans";
import { CouponModal } from "./CouponModal";

export interface CouponDTO {
  id: string;
  title: string;
  sport: string;
  competition: string;
  odds: string;
  confidence: number;
  riskLevel?: string; // "SAFE" | "MEDIUM" | "HIGH_ODDS" | "LIVE"
  bookmaker?: string;
  stakePercent?: string;
  accessType: string; // "VIP" | "SINGLE" | "FREE"
  priceFcfa: number;
  status: string; // "PENDING" | "WON" | "LOST"
  matches?: string | null;
  note: string | null;
  bookmakerCode: string | null;
  kickoffAt: string | Date | null;
  publishAt?: string | Date | null;
  isScheduled?: boolean;
  createdAt: string | Date;
  isUnlocked: boolean;
  previewImageUrl: string;
  hdImageUrl: string | null;
}

const RISK_META: Record<string, { label: string; cls: string }> = {
  SAFE: {
    label: "Safe",
    cls: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  },
  MEDIUM: {
    label: "Combiné",
    cls: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  },
  HIGH_ODDS: {
    label: "Grosse Cote",
    cls: "bg-orange-500/15 text-orange-300 border-orange-400/35",
  },
  LIVE: {
    label: "Live",
    cls: "bg-rose-500/15 text-rose-300 border-rose-400/35",
  },
};

export function CouponCard({ coupon }: { coupon: CouponDTO }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const statusMeta =
    COUPON_STATUS_META[coupon.status] || COUPON_STATUS_META.PENDING;
  const riskMeta =
    RISK_META[(coupon.riskLevel || "SAFE").toUpperCase()] || RISK_META.SAFE;
  const bookmaker = coupon.bookmaker || "1xBet";
  const stakePercent = coupon.stakePercent || "3";

  const isVipCard = coupon.accessType === "VIP";
  const isFreeCard = coupon.accessType === "FREE";
  const matchList = (coupon.matches || "")
    .split(/\r?\n/)
    .map((m) => m.trim())
    .filter(Boolean);

  function trackCouponActivity(eventType: "COUPON_VIEW" | "COUPON_COPY") {
    fetch("/api/presence/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType,
        couponTitle: coupon.title,
        couponCode: coupon.bookmakerCode || "",
        odds: coupon.odds,
        path: typeof window !== "undefined" ? window.location.pathname : "/coupons",
      }),
    }).catch(() => {});
  }

  function handleOpenModal() {
    setModalOpen(true);
    trackCouponActivity("COUPON_VIEW");
  }

  async function handleCopyCode() {
    if (!coupon.bookmakerCode) return;
    try {
      await navigator.clipboard.writeText(coupon.bookmakerCode);
      setCopied(true);
      trackCouponActivity("COUPON_COPY");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <>
      <article
        className={`group flex flex-col overflow-hidden rounded-3xl transition-all duration-200 hover:-translate-y-0.5 ${
          isVipCard
            ? "stadium-card-vip hover:shadow-glow-vip"
            : "stadium-card hover:shadow-glow"
        }`}
      >
        {/* Header badges */}
        <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-3 border-b border-white/5">
          <div className="flex flex-wrap items-center gap-1.5">
            {isVipCard ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-vip-400/20 border border-vip-400/40 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-vip-300">
                <Crown className="h-3 w-3" />
                VIP
              </span>
            ) : isFreeCard ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                <Sparkles className="h-3 w-3" />
                Gratuit
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-albiceleste-500/20 border border-albiceleste-400/40 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-albiceleste-300">
                <Ticket className="h-3 w-3" />
                Unique · {formatFcfa(coupon.priceFcfa)}
              </span>
            )}

            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${riskMeta.cls}`}
            >
              {riskMeta.label}
            </span>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.className}`}
          >
            {statusMeta.label}
          </span>
        </div>

        {/* Title & meta */}
        <div className="px-5 pt-3.5 pb-3 space-y-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-albiceleste-300/90">
              {coupon.sport} · {coupon.competition}
            </p>
            <h3 className="font-display text-2xl font-extrabold leading-tight text-white mt-0.5">
              {coupon.title}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            {coupon.kickoffAt && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-albiceleste-400" />
                {formatShortDateFr(coupon.kickoffAt)}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5 text-vip-400" />
              <strong className="text-slate-200">{bookmaker}</strong>
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <Camera className="h-3.5 w-3.5 text-albiceleste-300" />
              Capture officielle
            </span>
          </div>
        </div>

        {/* Contenu : Ticket complet si débloqué, sinon panneau d'accès propre */}
        {coupon.isUnlocked && coupon.hdImageUrl ? (
          <div className="px-5 pb-5 mt-auto space-y-3">
            <div
              onClick={handleOpenModal}
              className="relative overflow-hidden rounded-2xl border border-white/10 bg-stadium-950/95 p-2 flex items-center justify-center cursor-pointer"
            >
              <img
                src={coupon.hdImageUrl}
                alt={coupon.title}
                className="w-full max-h-[480px] object-contain rounded-xl transition-transform duration-300 group-hover:scale-[1.01]"
              />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl bg-stadium-950/90 border border-albiceleste-400/40 px-3 py-1.5 text-xs font-bold text-white shadow-lg">
                <Maximize2 className="h-3.5 w-3.5" />
                Agrandir
              </span>
              <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-[11px] font-extrabold text-stadium-950">
                <Unlock className="h-3 w-3" />
                Ouvert
              </span>
            </div>

            {coupon.note && (
              <p className="text-xs text-slate-300 leading-relaxed">
                {coupon.note}
              </p>
            )}

            {/* Pied de carte : Cote totale + Mise conseillée (% BK) */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-stadium-950/85 p-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Cote totale
                </p>
                <p className="font-display text-2xl font-extrabold text-albiceleste-300 leading-tight">
                  {coupon.odds}
                </p>
              </div>
              <div className="border-l border-white/10 pl-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Mise conseillée
                </p>
                <p className="font-display text-2xl font-extrabold text-white leading-tight">
                  {stakePercent} % BK
                </p>
              </div>
            </div>

            {coupon.bookmakerCode && (
              <div className="flex items-center justify-between rounded-xl border border-albiceleste-400/25 bg-albiceleste-500/10 px-3.5 py-2.5">
                <div className="text-xs">
                  <span className="text-slate-400">{bookmaker} : </span>
                  <span className="font-mono text-sm font-extrabold tracking-wider text-white">
                    {coupon.bookmakerCode}
                  </span>
                </div>
                <button
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 rounded-lg bg-albiceleste-400/20 px-2.5 py-1 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-400/35 transition"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copier
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="px-5 pb-5 mt-auto space-y-3">
            {/* Encadré Matchs du ticket + Pronostic masqué */}
            <div className="rounded-2xl border border-albiceleste-400/20 bg-stadium-950/90 p-3.5 space-y-3">
              {/* En-tête Match / Combiné + Badge Pronostic Masqué */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-200">
                  <span aria-hidden="true">⚽</span>
                  {matchList.length > 1
                    ? `Combiné · ${matchList.length} matchs`
                    : "Match du ticket"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  <Lock className="h-2.5 w-2.5" />
                  Pronostic masqué
                </span>
              </div>

              {/* Liste des matchs avec cadenas */}
              {matchList.length > 0 && (
                <div className="space-y-2">
                  {matchList.map((matchName, idx) => (
                    <div
                      key={`${coupon.id}-m-${idx}`}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-stadium-900/90 px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                            isVipCard
                              ? "bg-vip-400/20 text-vip-300 border border-vip-400/35"
                              : "bg-albiceleste-500/20 text-albiceleste-300 border border-albiceleste-400/35"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-white leading-snug">
                          {matchName}
                        </span>
                      </div>
                      <span
                        title="Pronostic masqué avant déblocage"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-vip-300"
                      >
                        <Lock className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Capture floutée (impossible à lire avant déblocage) */}
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-white/10 bg-stadium-900 select-none">
                <img
                  src={coupon.previewImageUrl}
                  alt="Capture floutée du coupon"
                  draggable={false}
                  className="h-full w-full object-cover object-top scale-110 blur-[9px] brightness-75 pointer-events-none select-none"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stadium-950/85 via-stadium-950/35 to-stadium-950/45 flex items-center justify-center p-3">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-stadium-950/85 backdrop-blur-sm px-3.5 py-1.5 text-[11px] font-extrabold text-white shadow-lg">
                    <Lock className="h-3.5 w-3.5 text-vip-300" />
                    Capture floutée · Débloquez pour voir
                  </div>
                </div>
              </div>

              {/* Cote + Capture incluse */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Cote
                  </span>
                  <span className="font-display text-3xl font-extrabold text-vip-300 leading-none">
                    {coupon.odds}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                  <Camera className="h-3.5 w-3.5" />
                  Capture {bookmaker} incluse
                </span>
              </div>

              {/* Boutons d'action */}
              {isVipCard ? (
                <Link
                  href="/vip"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-vip-300 to-vip-500 py-2.5 text-sm font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 transition"
                >
                  <Crown className="h-4 w-4" />
                  Débloquer avec le VIP
                </Link>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href={`/checkout?type=SINGLE&couponId=${coupon.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-albiceleste-400 to-albiceleste-600 py-2.5 px-3 text-xs sm:text-sm font-extrabold text-white shadow-glow hover:from-albiceleste-300 hover:to-albiceleste-500 transition"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Débloquer · {formatFcfa(coupon.priceFcfa)}
                  </Link>
                  <Link
                    href="/vip"
                    className="shrink-0 inline-flex items-center justify-center gap-1 rounded-xl border border-vip-400/40 bg-vip-400/15 py-2.5 px-3.5 text-xs sm:text-sm font-extrabold text-vip-300 hover:bg-vip-400/25 transition"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    VIP
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </article>

      {modalOpen && (
        <CouponModal coupon={coupon} onClose={() => setModalOpen(false)} />
      )}
    </>
  );
}

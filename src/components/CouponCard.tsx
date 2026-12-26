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

  async function handleCopyCode() {
    if (!coupon.bookmakerCode) return;
    try {
      await navigator.clipboard.writeText(coupon.bookmakerCode);
      setCopied(true);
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
          </div>
        </div>

        {/* Contenu : Ticket complet si débloqué, sinon panneau d'accès propre */}
        {coupon.isUnlocked && coupon.hdImageUrl ? (
          <div className="px-5 pb-5 mt-auto space-y-3">
            <div
              onClick={() => setModalOpen(true)}
              className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-stadium-950 cursor-pointer"
            >
              <img
                src={coupon.hdImageUrl}
                alt={coupon.title}
                className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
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
            <div className="rounded-2xl border border-albiceleste-400/20 bg-stadium-950/85 p-5 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-bold text-slate-300">
                <Lock className="h-3.5 w-3.5 text-albiceleste-400" />
                {isVipCard ? "Réservé aux abonnés VIP" : "Pronostic prêt à jouer"}
              </div>
              <p className="font-display text-4xl font-extrabold text-vip-300">
                Cote {coupon.odds}
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isVipCard
                  ? `Ticket complet + code ${bookmaker} débloqués immédiatement dès l'activation de votre Pass VIP.`
                  : `Ticket complet + code ${bookmaker} débloqués immédiatement après paiement de ${formatFcfa(coupon.priceFcfa)} via SasPay.`}
              </p>

              {isVipCard ? (
                <Link
                  href="/vip"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-vip-300 to-vip-500 py-2.5 text-sm font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 transition"
                >
                  <Crown className="h-4 w-4" />
                  Devenir VIP
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    href={`/checkout?type=SINGLE&couponId=${coupon.id}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-albiceleste-400 to-albiceleste-600 py-2.5 px-3 text-xs sm:text-sm font-extrabold text-white shadow-glow hover:from-albiceleste-300 hover:to-albiceleste-500 transition"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    Débloquer · {formatFcfa(coupon.priceFcfa)}
                  </Link>
                  <Link
                    href="/vip"
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-vip-400/35 bg-vip-400/10 py-2.5 px-3 text-xs sm:text-sm font-bold text-vip-300 hover:bg-vip-400/20 transition"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    Inclus VIP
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

import Link from "next/link";
import {
  BarChart3,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Crown,
  Trophy,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive } from "@/lib/auth";
import { CouponCard, type CouponDTO } from "@/components/CouponCard";
import {
  ResultProofsClient,
  type ResultProofDTO,
} from "@/components/ResultProofsClient";
import { formatShortDateFr } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function ResultatsPage() {
  const [user, settledCoupons, rawProofs] = await Promise.all([
    getCurrentUser(),
    prisma.coupon.findMany({
      where: { status: { in: ["WON", "LOST"] } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.resultProof.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  const isAdmin = user?.role === "ADMIN";
  const userIsVip = isVipActive(user?.vipExpiresAt) || isAdmin;

  const wonCoupons = settledCoupons.filter((c) => c.status === "WON");
  const lostCoupons = settledCoupons.filter((c) => c.status === "LOST");
  const totalSettled = settledCoupons.length;
  const winRate =
    totalSettled > 0 ? Math.round((wonCoupons.length / totalSettled) * 100) : 0;

  const avgWonOdd =
    wonCoupons.length > 0
      ? (
          wonCoupons.reduce(
            (sum, c) => sum + (parseFloat(c.odds.replace(",", ".")) || 0),
            0
          ) / wonCoupons.length
        ).toFixed(2)
      : "—";

  const wonCards: CouponDTO[] = wonCoupons.map((c) => ({
    id: c.id,
    title: c.title,
    sport: c.sport,
    competition: c.competition,
    odds: c.odds,
    confidence: c.confidence,
    riskLevel: c.riskLevel,
    bookmaker: c.bookmaker,
    stakePercent: c.stakePercent,
    accessType: c.accessType,
    priceFcfa: c.priceFcfa,
    status: c.status,
    matches: c.matches,
    note: c.note,
    bookmakerCode: c.bookmakerCode,
    kickoffAt: c.kickoffAt ? c.kickoffAt.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
    isUnlocked: true,
    previewImageUrl: `/api/coupons/${c.id}/preview`,
    hdImageUrl: `/api/coupons/${c.id}/image`,
  }));

  const proofs: ResultProofDTO[] = rawProofs.map((p) => ({
    id: p.id,
    title: p.title,
    category: p.category,
    odds: p.odds,
    dateLabel: p.dateLabel,
    imageUrl: `/api/result-proofs/${p.id}/image`,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      {/* En-tête */}
      <div className="stadium-card albiceleste-stripes rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-albiceleste-300">
            <BarChart3 className="h-4 w-4" />
            Bilan Transparent
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-white">
            Nos Résultats LMG 27
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Statistiques calculées en temps réel sur nos coupons clôturés et
            captures officielles des tickets validés.
          </p>
        </div>

        {!userIsVip && (
          <Link
            href="/vip"
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-vip-300 to-vip-500 px-5 py-3.5 text-sm font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 transition"
          >
            <Crown className="h-4 w-4" />
            Devenir VIP
          </Link>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stadium-card rounded-2xl p-5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Taux de réussite
          </p>
          <p className="font-display text-4xl font-extrabold text-emerald-300">
            {winRate} %
          </p>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-400"
              style={{ width: `${winRate}%` }}
            />
          </div>
        </div>

        <div className="stadium-card rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Coupons gagnés
          </p>
          <p className="font-display text-4xl font-extrabold text-emerald-300">
            {wonCoupons.length}
          </p>
          <p className="text-xs text-slate-400">
            Sur {totalSettled} clôturé{totalSettled > 1 ? "s" : ""}
          </p>
        </div>

        <div className="stadium-card rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <XCircle className="h-4 w-4 text-rose-400" />
            Coupons perdus
          </p>
          <p className="font-display text-4xl font-extrabold text-rose-300">
            {lostCoupons.length}
          </p>
          <p className="text-xs text-slate-400">Transparence totale</p>
        </div>

        <div className="stadium-card rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-vip-400" />
            Cote moyenne validée
          </p>
          <p className="font-display text-4xl font-extrabold text-vip-300">
            {avgWonOdd}
          </p>
          <p className="text-xs text-slate-400">Rentabilité long terme</p>
        </div>
      </div>

      {/* Preuves & Captures des Résultats (upload direct Admin + galerie publique) */}
      <ResultProofsClient initialProofs={proofs} isAdmin={isAdmin} />

      {/* Coupons marqués Validés */}
      {wonCards.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-albiceleste-400" />
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              Coupons Clôturés Gagnés ({wonCards.length})
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {wonCards.map((c) => (
              <CouponCard key={c.id} coupon={c} />
            ))}
          </div>
        </section>
      )}

      {/* Historique tableau */}
      <section className="stadium-card rounded-3xl overflow-hidden">
        <div className="border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-2xl font-extrabold uppercase text-white">
            Historique des tickets clôturés
          </h2>
        </div>
        {settledCoupons.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">
            Les tickets clôturés (Validés / Perdus) apparaîtront automatiquement ici.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-stadium-950/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Match / Coupon</th>
                  <th className="px-5 py-3.5">Catégorie</th>
                  <th className="px-5 py-3.5">Bookmaker</th>
                  <th className="px-5 py-3.5">Cote</th>
                  <th className="px-5 py-3.5">Mise</th>
                  <th className="px-5 py-3.5">Résultat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {settledCoupons.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-white">{c.title}</p>
                      <p className="text-xs text-slate-400">
                        {c.competition} · {formatShortDateFr(c.kickoffAt || c.createdAt)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          c.accessType === "VIP"
                            ? "bg-vip-400/20 text-vip-300"
                            : c.accessType === "SINGLE"
                              ? "bg-albiceleste-500/20 text-albiceleste-300"
                              : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {c.accessType === "VIP"
                          ? "VIP"
                          : c.accessType === "SINGLE"
                            ? "Unique"
                            : "Gratuit"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">
                      {c.bookmaker || "1xBet"}
                    </td>
                    <td className="px-5 py-3.5 font-display text-xl font-extrabold text-vip-300">
                      {c.odds}
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">
                      {c.stakePercent || "3"} %
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          c.status === "WON"
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                            : "bg-rose-500/15 text-rose-300 border border-rose-400/30"
                        }`}
                      >
                        {c.status === "WON" ? "Validé ✓" : "Perdu"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

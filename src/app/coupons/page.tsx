import { Suspense } from "react";
import Link from "next/link";
import { Crown, Ticket } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive } from "@/lib/auth";
import { activeCouponWhere } from "@/lib/coupons";
import { CouponsFeedClient } from "@/components/CouponsFeedClient";
import type { CouponDTO } from "@/components/CouponCard";

export const dynamic = "force-dynamic";

export default async function CouponsPage() {
  const now = new Date();
  const [
    user,
    rawCoupons,
    expiredFreeCount,
    expiredSingleCount,
    expiredVipCount,
  ] = await Promise.all([
    getCurrentUser(),
    prisma.coupon.findMany({
      where: activeCouponWhere(),
      orderBy: { createdAt: "desc" },
    }),
    prisma.coupon.count({
      where: {
        accessType: "FREE",
        status: "PENDING",
        kickoffAt: { lte: now },
      },
    }),
    prisma.coupon.count({
      where: {
        accessType: "SINGLE",
        status: "PENDING",
        kickoffAt: { lte: now },
      },
    }),
    prisma.coupon.count({
      where: {
        accessType: "VIP",
        status: "PENDING",
        kickoffAt: { lte: now },
      },
    }),
  ]);

  const userIsAdmin = user?.role === "ADMIN";
  const userIsVip = isVipActive(user?.vipExpiresAt) || userIsAdmin;

  let purchasedIds = new Set<string>();
  if (user) {
    const purchases = await prisma.couponPurchase.findMany({
      where: { userId: user.id },
      select: { couponId: true },
    });
    purchasedIds = new Set(purchases.map((p) => p.couponId));
  }

  const coupons: CouponDTO[] = rawCoupons.map((c) => {
    const isUnlocked =
      userIsVip ||
      c.accessType === "FREE" ||
      c.status === "WON" ||
      (c.accessType === "SINGLE" && purchasedIds.has(c.id));

    return {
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
      bookmakerCode: isUnlocked ? c.bookmakerCode : null,
      kickoffAt: c.kickoffAt ? c.kickoffAt.toISOString() : null,
      createdAt: c.createdAt.toISOString(),
      isUnlocked,
      previewImageUrl: `/api/coupons/${c.id}/preview`,
      hdImageUrl: isUnlocked ? `/api/coupons/${c.id}/image` : null,
    };
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="stadium-card albiceleste-stripes rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-albiceleste-300">
            <Ticket className="h-4 w-4" />
            LMG 27 Prono
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-white">
            Matchs du Jour
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Pronostics gratuits en accès libre, matchs uniques{" "}
            <strong className="text-white">1 000 FCFA &amp; 2 000 FCFA</strong>{" "}
            et espace VIP tout inclus avec paiement instantané{" "}
            <strong className="text-albiceleste-300">SasPay</strong>.
          </p>
        </div>

        {!userIsVip && (
          <Link
            href="/vip"
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-vip-300 to-vip-500 px-5 py-3.5 text-sm font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 transition"
          >
            <Crown className="h-4 w-4" />
            Devenir VIP (dès 15 000 F)
          </Link>
        )}
      </div>

      <Suspense
        fallback={
          <div className="py-12 text-center text-slate-400">Chargement...</div>
        }
      >
        <CouponsFeedClient
          coupons={coupons}
          userIsVip={userIsVip}
          hasExpiredFree={expiredFreeCount > 0}
          hasExpiredSingle={expiredSingleCount > 0}
          hasExpiredVip={expiredVipCount > 0}
        />
      </Suspense>
    </div>
  );
}

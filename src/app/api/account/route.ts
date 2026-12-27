import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive, getVipDaysRemaining } from "@/lib/auth";
import { activeCouponWhere, isCouponExpired } from "@/lib/coupons";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  }

  const userIsVip = isVipActive(user.vipExpiresAt);

  const isAdmin = user.role === "ADMIN";

  const [purchases, transactions, vipCoupons] = await Promise.all([
    prisma.couponPurchase.findMany({
      where: { userId: user.id },
      include: { coupon: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.transaction.findMany({
      where: { userId: user.id },
      include: {
        vipPlan: { select: { name: true } },
        coupon: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    isAdmin
      ? prisma.coupon.findMany({
          where: { accessType: { in: ["VIP", "SINGLE"] } },
          orderBy: { createdAt: "desc" },
          take: 25,
        })
      : userIsVip
        ? prisma.coupon.findMany({
            where: activeCouponWhere({ accessType: { in: ["VIP", "SINGLE"] } }),
            orderBy: { createdAt: "desc" },
            take: 25,
          })
        : Promise.resolve([]),
  ]);

  const visiblePurchases = isAdmin
    ? purchases
    : purchases.filter(
        (p) => p.coupon.status === "PENDING" && !isCouponExpired(p.coupon)
      );

  const unlockedSingleCoupons = visiblePurchases.map((p) => ({
    id: p.coupon.id,
    title: p.coupon.title,
    sport: p.coupon.sport,
    competition: p.coupon.competition,
    odds: p.coupon.odds,
    confidence: p.coupon.confidence,
    riskLevel: p.coupon.riskLevel,
    bookmaker: p.coupon.bookmaker,
    stakePercent: p.coupon.stakePercent,
    accessType: p.coupon.accessType,
    priceFcfa: p.coupon.priceFcfa,
    status: p.coupon.status,
    matches: p.coupon.matches,
    note: p.coupon.note,
    bookmakerCode: p.coupon.bookmakerCode,
    kickoffAt: p.coupon.kickoffAt,
    createdAt: p.coupon.createdAt,
    isUnlocked: true,
    previewImageUrl: `/api/coupons/${p.coupon.id}/preview`,
    hdImageUrl: `/api/coupons/${p.coupon.id}/image`,
  }));

  const unlockedVipCoupons = vipCoupons.map((c) => ({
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
    kickoffAt: c.kickoffAt,
    createdAt: c.createdAt,
    isUnlocked: true,
    previewImageUrl: `/api/coupons/${c.id}/preview`,
    hdImageUrl: `/api/coupons/${c.id}/image`,
  }));

  return NextResponse.json({
    user: {
      ...user,
      isVip: userIsVip,
      vipDaysRemaining: getVipDaysRemaining(user.vipExpiresAt),
    },
    unlockedSingleCoupons,
    unlockedVipCoupons,
    transactions,
  });
}

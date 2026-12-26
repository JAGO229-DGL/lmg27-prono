import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isVipActive } from "@/lib/auth";
import { getSasPayMode } from "@/lib/saspay";

function getPeriodBounds(period: string): { gte?: Date; lt?: Date } {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  if (period === "yesterday") {
    const startOfYesterday = new Date(startOfToday.getTime() - 86_400_000);
    return { gte: startOfYesterday, lt: startOfToday };
  }
  if (period === "today") {
    return { gte: startOfToday };
  }
  if (period === "week") {
    return { gte: new Date(now.getTime() - 7 * 86_400_000) };
  }
  if (period === "month") {
    return { gte: new Date(now.getTime() - 30 * 86_400_000) };
  }
  return {};
}

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") || "all"; // yesterday | today | week | month | all
  const bounds = getPeriodBounds(period);
  const dateFilter =
    bounds.gte || bounds.lt
      ? {
          ...(bounds.gte ? { gte: bounds.gte } : {}),
          ...(bounds.lt ? { lt: bounds.lt } : {}),
        }
      : undefined;

  const [
    users,
    transactions,
    couponsCount,
    paidSum,
    singleSalesCount,
    vipSalesCount,
    newUsersCount,
  ] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        vipExpiresAt: true,
        createdAt: true,
        _count: { select: { purchases: true, transactions: true } },
      },
      take: 100,
    }),
    prisma.transaction.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        vipPlan: { select: { name: true } },
        coupon: { select: { title: true } },
      },
      take: 100,
    }),
    prisma.coupon.count(),
    prisma.transaction.aggregate({
      where: {
        status: "PAID",
        ...(dateFilter ? { paidAt: dateFilter } : {}),
      },
      _sum: { amountFcfa: true },
      _count: true,
    }),
    prisma.transaction.count({
      where: {
        status: "PAID",
        type: "SINGLE",
        ...(dateFilter ? { paidAt: dateFilter } : {}),
      },
    }),
    prisma.transaction.count({
      where: {
        status: "PAID",
        type: "VIP",
        ...(dateFilter ? { paidAt: dateFilter } : {}),
      },
    }),
    prisma.user.count({
      where: {
        role: "USER",
        ...(dateFilter ? { createdAt: dateFilter } : {}),
      },
    }),
  ]);

  const activeVipCount = users.filter(
    (u) => u.role !== "ADMIN" && isVipActive(u.vipExpiresAt)
  ).length;

  return NextResponse.json({
    period,
    saspayMode: getSasPayMode(),
    kpis: {
      totalRevenueFcfa: paidSum._sum.amountFcfa || 0,
      paidTransactions: paidSum._count || 0,
      singleSalesCount,
      vipSalesCount,
      newUsersCount,
      totalUsers: users.filter((u) => u.role !== "ADMIN").length,
      activeVipCount,
      couponsCount,
    },
    users,
    transactions,
  });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const body = await request.json();
  const userId = String(body.userId || "");
  const days = Number(body.days || 0);

  if (!userId) {
    return NextResponse.json({ error: "Utilisateur manquant." }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) {
    return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  }

  let newExpiry: Date | null = null;
  if (days > 0) {
    const base =
      target.vipExpiresAt && target.vipExpiresAt.getTime() > Date.now()
        ? target.vipExpiresAt
        : new Date();
    newExpiry = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { vipExpiresAt: newExpiry },
    select: { id: true, name: true, email: true, vipExpiresAt: true },
  });

  return NextResponse.json({ user: updated });
}

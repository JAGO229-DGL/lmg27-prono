import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isVipActive } from "@/lib/auth";
import { isSasPaySandbox } from "@/lib/saspay";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const [users, transactions, couponsCount, paidSum] = await Promise.all([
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
      where: { status: "PAID" },
      _sum: { amountFcfa: true },
      _count: true,
    }),
  ]);

  const activeVipCount = users.filter(
    (u) => u.role !== "ADMIN" && isVipActive(u.vipExpiresAt)
  ).length;

  return NextResponse.json({
    saspayMode: isSasPaySandbox() ? "sandbox" : "production",
    kpis: {
      totalRevenueFcfa: paidSum._sum.amountFcfa || 0,
      paidTransactions: paidSum._count || 0,
      totalUsers: users.length,
      activeVipCount,
      couponsCount,
    },
    users,
    transactions,
  });
}

/**
 * Permet à l'admin d'accorder ou prolonger manuellement un VIP à un membre
 * (pratique si un client a payé directement via WhatsApp / Mobile Money hors ligne).
 */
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

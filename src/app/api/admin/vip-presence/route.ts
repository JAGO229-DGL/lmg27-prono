import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isVipActive, getVipDaysRemaining } from "@/lib/auth";

const ONLINE_WINDOW_MS = 75_000; // 75s de tolérance (ping toutes les 25s)

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  }

  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // Tous les abonnés VIP (actifs ou ayant eu un abonnement VIP)
  const vipUsers = await prisma.user.findMany({
    where: {
      role: { not: "ADMIN" },
      vipExpiresAt: { not: null },
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      vipExpiresAt: true,
      isOnline: true,
      lastLoginAt: true,
      lastSeenAt: true,
      lastLogoutAt: true,
      currentPath: true,
      currentAction: true,
      createdAt: true,
    },
    orderBy: [{ lastSeenAt: "desc" }, { createdAt: "desc" }],
  });

  const vipIds = vipUsers.map((u) => u.id);

  const [logs, couponTakes24h] = await Promise.all([
    vipIds.length > 0
      ? prisma.userActivityLog.findMany({
          where: { userId: { in: vipIds } },
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 80,
        })
      : Promise.resolve([]),
    vipIds.length > 0
      ? prisma.userActivityLog.count({
          where: {
            userId: { in: vipIds },
            eventType: { in: ["COUPON_VIEW", "COUPON_COPY"] },
            createdAt: { gte: last24h },
          },
        })
      : Promise.resolve(0),
  ]);

  const vips = vipUsers
    .map((u) => {
      const seenAgeMs = u.lastSeenAt
        ? now.getTime() - u.lastSeenAt.getTime()
        : Infinity;
      const online = Boolean(u.isOnline && seenAgeMs <= ONLINE_WINDOW_MS);
      const isTakingCoupon =
        online &&
        Boolean(u.currentAction?.startsWith("En train de prendre"));

      // Heure effective de dernière déconnexion :
      // si hors ligne et lastSeenAt est plus récent que lastLogoutAt (onglet fermé silencieusement), on affiche lastSeenAt
      const effectiveLogoutAt =
        !online &&
        u.lastSeenAt &&
        (!u.lastLogoutAt || u.lastSeenAt > u.lastLogoutAt)
          ? u.lastSeenAt
          : u.lastLogoutAt;

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        isVipActive: isVipActive(u.vipExpiresAt),
        vipDaysRemaining: getVipDaysRemaining(u.vipExpiresAt),
        vipExpiresAt: u.vipExpiresAt,
        online,
        isTakingCoupon,
        currentPath: online ? u.currentPath : null,
        currentAction: online ? u.currentAction : null,
        lastLoginAt: u.lastLoginAt,
        lastSeenAt: u.lastSeenAt,
        lastLogoutAt: effectiveLogoutAt,
      };
    })
    .sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      if (a.isVipActive !== b.isVipActive) return a.isVipActive ? -1 : 1;
      const ta = a.lastSeenAt ? new Date(a.lastSeenAt).getTime() : 0;
      const tb = b.lastSeenAt ? new Date(b.lastSeenAt).getTime() : 0;
      return tb - ta;
    });

  const onlineCount = vips.filter((v) => v.online).length;
  const takingCouponCount = vips.filter((v) => v.isTakingCoupon).length;
  const activeVipCount = vips.filter((v) => v.isVipActive).length;

  return NextResponse.json({
    onlineCount,
    takingCouponCount,
    activeVipCount,
    couponTakes24h,
    vips,
    logs: logs.map((l) => ({
      id: l.id,
      userId: l.userId,
      userName: l.user.name,
      userEmail: l.user.email,
      eventType: l.eventType,
      detail: l.detail,
      path: l.path,
      createdAt: l.createdAt,
    })),
  });
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const OFFLINE_THRESHOLD_MS = 90_000; // 90s sans ping => considéré déconnecté

function labelForPath(p: string): string {
  if (p.startsWith("/coupons")) return "Consulte les Matchs du Jour";
  if (p.startsWith("/chat-vip")) return "Dans le Chat VIP";
  if (p.startsWith("/compte")) return "Sur son Espace VIP";
  if (p.startsWith("/checkout")) return "Sur la page de paiement";
  if (p.startsWith("/vip")) return "Consulte les offres VIP";
  if (p.startsWith("/resultats")) return "Consulte les Résultats";
  if (p.startsWith("/direct")) return "Consulte les matchs En direct";
  return "Sur la page d'accueil";
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    let pathname = "/";
    try {
      const body = await request.json();
      if (typeof body?.path === "string" && body.path.trim()) {
        pathname = body.path.trim().slice(0, 120);
      }
    } catch {
      // body optionnel
    }

    const now = new Date();
    const existing = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        isOnline: true,
        lastSeenAt: true,
        lastLoginAt: true,
        lastLogoutAt: true,
        currentAction: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    const lastSeenMs = existing.lastSeenAt ? existing.lastSeenAt.getTime() : 0;
    const gapMs = lastSeenMs ? now.getTime() - lastSeenMs : Infinity;
    const wasOffline = !existing.isOnline || gapMs > OFFLINE_THRESHOLD_MS;

    // Préserver pendant 45s l'action "En train de prendre un coupon"
    const keepCouponAction =
      !wasOffline &&
      Boolean(existing.currentAction?.startsWith("En train de prendre")) &&
      gapMs < 45_000;

    const nextAction = keepCouponAction
      ? existing.currentAction
      : labelForPath(pathname);

    // Si l'utilisateur était parti silencieusement (onglet fermé) sans logout explicite,
    // on mémorise sa dernière activité comme heure de déconnexion précédente.
    const inferredPrevLogout =
      wasOffline &&
      existing.lastSeenAt &&
      (!existing.lastLogoutAt || existing.lastSeenAt > existing.lastLogoutAt)
        ? existing.lastSeenAt
        : existing.lastLogoutAt;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isOnline: true,
        lastSeenAt: now,
        lastLoginAt: wasOffline ? now : existing.lastLoginAt || now,
        lastLogoutAt: inferredPrevLogout,
        currentPath: pathname,
        currentAction: nextAction,
      },
    });

    if (wasOffline && user.role !== "ADMIN") {
      // Si une déconnexion silencieuse n'avait pas été journalisée, on la consigne aussi
      if (
        inferredPrevLogout &&
        inferredPrevLogout !== existing.lastLogoutAt
      ) {
        await prisma.userActivityLog.create({
          data: {
            userId: user.id,
            eventType: "LOGOUT",
            detail: "Déconnexion automatique (session inactive)",
            path: pathname,
            createdAt: inferredPrevLogout,
          },
        });
      }

      await prisma.userActivityLog.create({
        data: {
          userId: user.id,
          eventType: existing.lastLoginAt ? "RECONNECT" : "LOGIN",
          detail: existing.lastLoginAt
            ? `Revenu en ligne (${labelForPath(pathname)})`
            : `Connecté (${labelForPath(pathname)})`,
          path: pathname,
        },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/presence/ping error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

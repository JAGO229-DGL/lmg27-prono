import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: true });
    }

    const now = new Date();

    const existing = await prisma.user.findUnique({
      where: { id: user.id },
      select: { isOnline: true, lastLogoutAt: true, currentPath: true },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isOnline: false,
        lastLogoutAt: now,
        currentAction: null,
      },
    });

    // Évite les doublons de log si l'utilisateur rafraîchit rapidement (< 15s)
    const recentlyLoggedOut =
      existing?.lastLogoutAt &&
      now.getTime() - existing.lastLogoutAt.getTime() < 15_000;

    if (user.role !== "ADMIN" && existing?.isOnline && !recentlyLoggedOut) {
      await prisma.userActivityLog.create({
        data: {
          userId: user.id,
          eventType: "LOGOUT",
          detail: "A quitté le site (onglet fermé ou déconnexion)",
          path: existing.currentPath || "/",
        },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/presence/leave error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

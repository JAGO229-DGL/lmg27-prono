import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (user) {
      const now = new Date();
      await prisma.user.update({
        where: { id: user.id },
        data: {
          isOnline: false,
          lastLogoutAt: now,
          currentAction: null,
        },
      });

      if (user.role !== "ADMIN") {
        await prisma.userActivityLog.create({
          data: {
            userId: user.id,
            eventType: "LOGOUT",
            detail: "Déconnexion manuelle du compte",
            path: "/",
          },
        });
      }
    }
  } catch {
    // ne jamais bloquer la déconnexion
  }

  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}

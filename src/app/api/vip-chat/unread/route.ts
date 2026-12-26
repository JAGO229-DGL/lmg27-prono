import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive } from "@/lib/auth";

/**
 * Retourne le nombre de messages non lus dans le Chat VIP pour l'utilisateur connecté
 * (VIP actif ou Admin) + l'aperçu du dernier message reçu pour afficher la notification.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && !isVipActive(user.vipExpiresAt))) {
    return NextResponse.json({ unreadCount: 0, latest: null });
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { lastVipChatReadAt: true, createdAt: true },
  });

  const since = dbUser?.lastVipChatReadAt || dbUser?.createdAt || new Date(0);

  const [unreadCount, latestRow] = await Promise.all([
    prisma.vipChatMessage.count({
      where: {
        userId: { not: user.id },
        createdAt: { gt: since },
      },
    }),
    prisma.vipChatMessage.findFirst({
      where: {
        userId: { not: user.id },
        createdAt: { gt: since },
      },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, role: true } },
      },
    }),
  ]);

  return NextResponse.json({
    unreadCount,
    latest: latestRow
      ? {
          id: latestRow.id,
          authorName: latestRow.user.name,
          authorRole: latestRow.user.role,
          preview: latestRow.audioFile
            ? "🎙️ Nouveau message vocal"
            : latestRow.content.slice(0, 90),
          createdAt: latestRow.createdAt,
        }
      : null,
  });
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive } from "@/lib/auth";

async function requireVipOrAdmin() {
  const user = await getCurrentUser();
  if (!user) return { user: null, status: 401 as const };
  const allowed = user.role === "ADMIN" || isVipActive(user.vipExpiresAt);
  if (!allowed) return { user: null, status: 403 as const };
  return { user, status: 200 as const };
}

export async function GET() {
  const { user, status } = await requireVipOrAdmin();
  if (!user) {
    return NextResponse.json(
      {
        error:
          status === 401
            ? "Connectez-vous pour accéder au Chat VIP."
            : "Ce chat privé est réservé uniquement aux abonnés VIP actifs.",
      },
      { status }
    );
  }

  const rows = await prisma.vipChatMessage.findMany({
    orderBy: { createdAt: "desc" },
    take: 80,
    include: {
      user: { select: { id: true, name: true, role: true } },
      replyTo: {
        select: {
          id: true,
          content: true,
          user: { select: { name: true, role: true } },
        },
      },
    },
  });

  // Remettre dans l'ordre chronologique (du plus ancien au plus récent)
  const messages = rows.reverse().map((m) => ({
    id: m.id,
    content: m.content,
    createdAt: m.createdAt,
    author: {
      id: m.user.id,
      name: m.user.name,
      role: m.user.role,
    },
    replyTo: m.replyTo
      ? {
          id: m.replyTo.id,
          content: m.replyTo.content,
          authorName: m.replyTo.user.name,
          authorRole: m.replyTo.user.role,
        }
      : null,
  }));

  return NextResponse.json({
    messages,
    currentUser: {
      id: user.id,
      name: user.name,
      role: user.role,
    },
  });
}

export async function POST(request: Request) {
  const { user, status } = await requireVipOrAdmin();
  if (!user) {
    return NextResponse.json(
      { error: "Accès réservé aux abonnés VIP actifs et à l'administrateur." },
      { status }
    );
  }

  try {
    const body = await request.json();
    const content = String(body.content || "").trim();
    const replyToId = body.replyToId ? String(body.replyToId).trim() : null;

    if (!content) {
      return NextResponse.json(
        { error: "Votre message ne peut pas être vide." },
        { status: 400 }
      );
    }

    if (content.length > 1000) {
      return NextResponse.json(
        { error: "Message trop long (1 000 caractères max.)." },
        { status: 400 }
      );
    }

    let validReplyToId: string | null = null;
    if (replyToId) {
      const target = await prisma.vipChatMessage.findUnique({
        where: { id: replyToId },
        select: { id: true },
      });
      if (target) validReplyToId = target.id;
    }

    const created = await prisma.vipChatMessage.create({
      data: {
        userId: user.id,
        content,
        replyToId: validReplyToId,
      },
      include: {
        user: { select: { id: true, name: true, role: true } },
        replyTo: {
          select: {
            id: true,
            content: true,
            user: { select: { name: true, role: true } },
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: {
          id: created.id,
          content: created.content,
          createdAt: created.createdAt,
          author: {
            id: created.user.id,
            name: created.user.name,
            role: created.user.role,
          },
          replyTo: created.replyTo
            ? {
                id: created.replyTo.id,
                content: created.replyTo.content,
                authorName: created.replyTo.user.name,
                authorRole: created.replyTo.user.role,
              }
            : null,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/vip-chat error:", err);
    return NextResponse.json(
      { error: "Impossible d'envoyer le message." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { user, status } = await requireVipOrAdmin();
  if (!user) {
    return NextResponse.json({ error: "Accès refusé." }, { status });
  }

  const { searchParams } = new URL(request.url);
  const id = String(searchParams.get("id") || "");
  if (!id) {
    return NextResponse.json({ error: "ID manquant." }, { status: 400 });
  }

  const existing = await prisma.vipChatMessage.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Message introuvable." }, { status: 404 });
  }

  if (user.role !== "ADMIN" && existing.userId !== user.id) {
    return NextResponse.json(
      { error: "Vous ne pouvez supprimer que vos propres messages." },
      { status: 403 }
    );
  }

  await prisma.vipChatMessage.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

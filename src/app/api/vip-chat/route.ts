import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive } from "@/lib/auth";
import { sendPushToActiveVips } from "@/lib/web-push";

function getVipAudioDir(): string {
  const root =
    process.env.STORAGE_DIR && process.env.STORAGE_DIR.trim()
      ? path.resolve(process.env.STORAGE_DIR.trim())
      : path.join(process.cwd(), "storage");
  return path.join(root, "vip-audio");
}

function extensionFromAudioMime(mime: string): string {
  const m = mime.toLowerCase();
  if (m.includes("mp4") || m.includes("m4a") || m.includes("aac")) return ".m4a";
  if (m.includes("ogg")) return ".ogg";
  if (m.includes("mpeg") || m.includes("mp3")) return ".mp3";
  if (m.includes("wav")) return ".wav";
  return ".webm";
}

async function requireVipOrAdmin() {
  const user = await getCurrentUser();
  if (!user) return { user: null, status: 401 as const };
  const allowed = user.role === "ADMIN" || isVipActive(user.vipExpiresAt);
  if (!allowed) return { user: null, status: 403 as const };
  return { user, status: 200 as const };
}

function serializeMessage(m: {
  id: string;
  content: string;
  audioFile: string | null;
  audioDurationSec: number | null;
  isBroadcast: boolean;
  createdAt: Date;
  user: { id: string; name: string; role: string };
  replyTo: {
    id: string;
    content: string;
    audioFile: string | null;
    user: { name: string; role: string };
  } | null;
}) {
  return {
    id: m.id,
    content: m.content,
    audioUrl: m.audioFile ? `/api/vip-chat/${m.id}/audio` : null,
    audioDurationSec: m.audioDurationSec,
    isBroadcast: m.isBroadcast,
    createdAt: m.createdAt,
    author: {
      id: m.user.id,
      name: m.user.name,
      role: m.user.role,
    },
    replyTo: m.replyTo
      ? {
          id: m.replyTo.id,
          content:
            m.replyTo.content ||
            (m.replyTo.audioFile ? "🎙️ Message vocal" : ""),
          authorName: m.replyTo.user.name,
          authorRole: m.replyTo.user.role,
        }
      : null,
  };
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

  // Marquer automatiquement le chat comme lu dès qu'il est consulté
  await prisma.user.update({
    where: { id: user.id },
    data: { lastVipChatReadAt: new Date() },
  });

  const rows = await prisma.vipChatMessage.findMany({
    orderBy: { createdAt: "desc" },
    take: 80,
    include: {
      user: { select: { id: true, name: true, role: true } },
      replyTo: {
        select: {
          id: true,
          content: true,
          audioFile: true,
          user: { select: { name: true, role: true } },
        },
      },
    },
  });

  return NextResponse.json({
    messages: rows.reverse().map(serializeMessage),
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
    const contentType = request.headers.get("content-type") || "";
    let content = "";
    let replyToId: string | null = null;
    let audioFile: string | null = null;
    let audioMimeType: string | null = null;
    let audioDurationSec: number | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      content = String(formData.get("content") || "").trim();
      const rawReply = String(formData.get("replyToId") || "").trim();
      replyToId = rawReply || null;
      const rawDur = Number(formData.get("durationSec") || 0);
      if (Number.isFinite(rawDur) && rawDur > 0) {
        audioDurationSec = Math.min(600, Math.round(rawDur));
      }

      const audio = formData.get("audio");
      if (audio instanceof File && audio.size > 0) {
        if (audio.size > 12 * 1024 * 1024) {
          return NextResponse.json(
            { error: "Le message vocal ne doit pas dépasser 12 Mo." },
            { status: 400 }
          );
        }
        const dir = getVipAudioDir();
        await fs.mkdir(dir, { recursive: true });
        audioMimeType = audio.type || "audio/webm";
        const ext = extensionFromAudioMime(audioMimeType);
        audioFile = `voice-${Date.now()}-${crypto.randomBytes(5).toString("hex")}${ext}`;
        const buf = Buffer.from(await audio.arrayBuffer());
        await fs.writeFile(path.join(dir, audioFile), buf);
      }
    } else {
      const body = await request.json();
      content = String(body.content || "").trim();
      replyToId = body.replyToId ? String(body.replyToId).trim() : null;
    }

    if (!content && !audioFile) {
      return NextResponse.json(
        { error: "Écrivez un message ou enregistrez un vocal." },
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
        audioFile,
        audioMimeType,
        audioDurationSec,
        replyToId: validReplyToId,
      },
      include: {
        user: { select: { id: true, name: true, role: true } },
        replyTo: {
          select: {
            id: true,
            content: true,
            audioFile: true,
            user: { select: { name: true, role: true } },
          },
        },
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastVipChatReadAt: new Date() },
    });

    // Quand l'Admin écrit ou envoie un vocal dans le Chat VIP, pousser une vraie notification téléphone aux abonnés VIP
    if (user.role === "ADMIN") {
      const pushBody = audioFile
        ? content
          ? `🎤 Vocal (${audioDurationSec || 1}s) : ${content.slice(0, 120)}`
          : `🎤 Nouveau message vocal (${audioDurationSec || 1}s) dans le Chat VIP`
        : content.slice(0, 160);

      sendPushToActiveVips({
        title: "💬 Message de LMG 27 Admin",
        body: pushBody,
        url: "/chat-vip",
        tag: `lmg27-chat-${created.id}`,
      }).catch((e) => console.error("VIP chat push error:", e));
    }

    return NextResponse.json(
      { message: serializeMessage(created) },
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

  if (existing.audioFile) {
    try {
      await fs.unlink(
        path.join(getVipAudioDir(), path.basename(existing.audioFile))
      );
    } catch {
      // ignore
    }
  }

  return NextResponse.json({ ok: true });
}

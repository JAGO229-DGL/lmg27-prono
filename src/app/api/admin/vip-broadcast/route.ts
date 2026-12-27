import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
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

/**
 * GET /api/admin/vip-broadcast
 * Retourne le nombre d'abonnés VIP actifs et le nombre d'appareils abonnés aux alertes Push.
 */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  }

  const now = new Date();
  const activeVips = await prisma.user.findMany({
    where: {
      role: { not: "ADMIN" },
      vipExpiresAt: { gt: now },
    },
    select: { id: true },
  });
  const vipIds = activeVips.map((u) => u.id);

  const subscribedDevices =
    vipIds.length > 0
      ? await prisma.pushSubscription.count({
          where: { userId: { in: vipIds } },
        })
      : 0;

  return NextResponse.json({
    activeVipCount: vipIds.length,
    subscribedDevices,
  });
}

/**
 * POST /api/admin/vip-broadcast
 * Envoie en 1 clic un message (texte et/ou vocal) à TOUS les abonnés VIP actifs :
 * 1) Publié dans le Chat VIP avec le badge « Annonce VIP » (notifie dans le site + badge rouge)
 * 2) Déclenche une vraie notification Push sur les téléphones des VIP (même site fermé)
 */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    let content = "";
    let audioFile: string | null = null;
    let audioMimeType: string | null = null;
    let audioDurationSec: number | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      content = String(formData.get("content") || "").trim();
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
    }

    if (!content && !audioFile) {
      return NextResponse.json(
        { error: "Écrivez un message ou enregistrez un vocal à envoyer aux VIP." },
        { status: 400 }
      );
    }

    if (content.length > 1000) {
      return NextResponse.json(
        { error: "Message trop long (1 000 caractères max.)." },
        { status: 400 }
      );
    }

    // 1. Créer le message d'annonce dans le Chat VIP
    const message = await prisma.vipChatMessage.create({
      data: {
        userId: admin.id,
        content,
        audioFile,
        audioMimeType,
        audioDurationSec,
        isBroadcast: true,
      },
    });

    await prisma.user.update({
      where: { id: admin.id },
      data: { lastVipChatReadAt: new Date() },
    });

    // 2. Envoyer les vraies notifications Push sur les téléphones des VIP actifs
    const pushBody = audioFile
      ? content
        ? `🎤 Vocal (${audioDurationSec || 1}s) : ${content.slice(0, 120)}`
        : `🎤 Nouveau message vocal (${audioDurationSec || 1}s) de LMG 27 Admin !`
      : content.slice(0, 160);

    const pushStats = await sendPushToActiveVips({
      title: "📢 Annonce VIP — LMG 27 Prono",
      body: pushBody,
      url: "/chat-vip",
      tag: `lmg27-broadcast-${message.id}`,
    });

    return NextResponse.json(
      {
        ok: true,
        messageId: message.id,
        ...pushStats,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/vip-broadcast error:", err);
    return NextResponse.json(
      { error: "Erreur lors de l'envoi aux abonnés VIP." },
      { status: 500 }
    );
  }
}

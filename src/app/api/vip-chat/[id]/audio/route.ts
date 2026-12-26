import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive } from "@/lib/auth";

function getVipAudioDir(): string {
  const root =
    process.env.STORAGE_DIR && process.env.STORAGE_DIR.trim()
      ? path.resolve(process.env.STORAGE_DIR.trim())
      : path.join(process.cwd(), "storage");
  return path.join(root, "vip-audio");
}

/**
 * Sert les notes vocales du Chat VIP avec support Range HTTP (206 Partial Content)
 * pour une lecture fluide sur Safari / iOS, Android et Chrome.
 * Strictement réservé aux membres VIP actifs et à l'Admin.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && !isVipActive(user.vipExpiresAt))) {
      return NextResponse.json({ error: "Accès réservé VIP." }, { status: 403 });
    }

    const { id } = await context.params;
    const msg = await prisma.vipChatMessage.findUnique({
      where: { id },
      select: { audioFile: true, audioMimeType: true },
    });

    if (!msg?.audioFile) {
      return NextResponse.json({ error: "Vocal introuvable." }, { status: 404 });
    }

    const filePath = path.join(getVipAudioDir(), path.basename(msg.audioFile));
    const buf = await fs.readFile(filePath);
    const total = buf.length;
    const mime = msg.audioMimeType || "audio/webm";

    const range = request.headers.get("range");
    if (range) {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      if (match) {
        const start = parseInt(match[1], 10);
        const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
        if (start >= 0 && start <= end && end < total) {
          const chunk = buf.subarray(start, end + 1);
          return new NextResponse(new Uint8Array(chunk), {
            status: 206,
            headers: {
              "Content-Type": mime,
              "Content-Range": `bytes ${start}-${end}/${total}`,
              "Accept-Ranges": "bytes",
              "Content-Length": String(chunk.length),
              "Cache-Control": "private, max-age=3600",
            },
          });
        }
      }
    }

    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Accept-Ranges": "bytes",
        "Content-Length": String(total),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Vocal introuvable." }, { status: 404 });
  }
}

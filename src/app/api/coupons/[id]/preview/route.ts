import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPreviewCouponPath } from "@/lib/image-blur";

/**
 * Sert la miniature floutée publique depuis STORAGE_DIR/previews
 * (avec fallback sur public/previews pour les anciens fichiers locaux).
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const coupon = await prisma.coupon.findUnique({ where: { id } });
    if (!coupon) {
      return NextResponse.json({ error: "Introuvable." }, { status: 404 });
    }

    let fileBuffer: Buffer;
    try {
      fileBuffer = await fs.readFile(getPreviewCouponPath(coupon.previewImagePath));
    } catch {
      const legacyPath = path.join(
        process.cwd(),
        "public",
        "previews",
        path.basename(coupon.previewImagePath)
      );
      fileBuffer = await fs.readFile(legacyPath);
    }

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Aperçu introuvable." }, { status: 404 });
  }
}

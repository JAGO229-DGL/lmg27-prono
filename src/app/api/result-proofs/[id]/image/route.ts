import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getPrivateCouponsDir,
  getMimeTypeFromFilename,
} from "@/lib/image-blur";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const proof = await prisma.resultProof.findUnique({ where: { id } });
    if (!proof) {
      return NextResponse.json({ error: "Introuvable." }, { status: 404 });
    }

    const filePath = path.join(
      getPrivateCouponsDir(),
      path.basename(proof.imageFile)
    );
    const buffer = await fs.readFile(filePath);
    const contentType = getMimeTypeFromFilename(proof.imageFile);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image introuvable." }, { status: 404 });
  }
}

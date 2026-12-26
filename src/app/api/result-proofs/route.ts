import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
  ensureStorageDirs,
  getPrivateCouponsDir,
  sanitizeExtension,
} from "@/lib/image-blur";

export async function GET() {
  const proofs = await prisma.resultProof.findMany({
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return NextResponse.json({
    proofs: proofs.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      odds: p.odds,
      dateLabel: p.dateLabel,
      imageUrl: `/api/result-proofs/${p.id}/image`,
      createdAt: p.createdAt,
    })),
  });
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Accès réservé à l'administrateur." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("screenshot");
    const title = String(formData.get("title") || "").trim();
    const category = String(formData.get("category") || "VIP").toUpperCase();
    const odds = String(formData.get("odds") || "").trim();
    const dateLabel = String(formData.get("dateLabel") || "Aujourd'hui").trim();

    if (!title || !odds) {
      return NextResponse.json(
        { error: "Le titre et la cote validée sont obligatoires." },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Veuillez sélectionner une capture de ticket gagné." },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "L'image ne doit pas dépasser 10 Mo." },
        { status: 400 }
      );
    }

    await ensureStorageDirs();
    const ext = sanitizeExtension(file.name || "proof.png", file.type);
    const filename = `proof-${Date.now()}-${crypto.randomBytes(5).toString("hex")}${ext}`;
    const fullPath = path.join(getPrivateCouponsDir(), filename);

    const buf = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(fullPath, buf);

    const created = await prisma.resultProof.create({
      data: {
        title,
        category: ["VIP", "SINGLE", "FREE"].includes(category) ? category : "VIP",
        odds,
        dateLabel: dateLabel || "Aujourd'hui",
        imageFile: filename,
      },
    });

    return NextResponse.json(
      {
        proof: {
          ...created,
          imageUrl: `/api/result-proofs/${created.id}/image`,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/result-proofs error:", err);
    return NextResponse.json(
      { error: "Erreur lors de la publication de la capture." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = String(searchParams.get("id") || "");
  if (!id) {
    return NextResponse.json({ error: "ID manquant." }, { status: 400 });
  }

  const existing = await prisma.resultProof.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Capture introuvable." }, { status: 404 });
  }

  await prisma.resultProof.delete({ where: { id } });
  try {
    await fs.unlink(path.join(getPrivateCouponsDir(), path.basename(existing.imageFile)));
  } catch {
    // ignore
  }

  return NextResponse.json({ ok: true });
}

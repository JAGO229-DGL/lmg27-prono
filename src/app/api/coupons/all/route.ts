import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { deleteCouponImages } from "@/lib/image-blur";

/**
 * Supprime en 1 clic TOUS les coupons présents sur la plateforme
 * (ainsi que leurs captures d'écran sur le disque). Réservé à l'Admin.
 */
export async function DELETE() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Accès réservé à l'administrateur." },
      { status: 403 }
    );
  }

  const all = await prisma.coupon.findMany();

  for (const c of all) {
    await prisma.coupon.delete({ where: { id: c.id } });
    await deleteCouponImages(c.privateImageFile, c.previewImagePath);
  }

  return NextResponse.json({ deletedCount: all.length });
}

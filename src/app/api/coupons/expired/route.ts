import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { deleteCouponImages } from "@/lib/image-blur";

/**
 * Supprime en 1 clic tous les coupons PENDING dont l'heure de coup d'envoi est dépassée.
 */
export async function DELETE() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès réservé à l'admin." }, { status: 403 });
  }

  const expired = await prisma.coupon.findMany({
    where: {
      status: "PENDING",
      kickoffAt: { lte: new Date() },
    },
  });

  for (const c of expired) {
    await prisma.coupon.delete({ where: { id: c.id } });
    await deleteCouponImages(c.privateImageFile, c.previewImagePath);
  }

  return NextResponse.json({ deletedCount: expired.length });
}

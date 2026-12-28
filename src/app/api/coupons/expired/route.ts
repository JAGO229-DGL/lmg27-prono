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

  try {
    const now = new Date();
    const expired = await prisma.coupon.findMany({
      where: {
        status: "PENDING",
        kickoffAt: { lte: now },
      },
      select: { id: true, privateImageFile: true, previewImagePath: true },
    });

    const ids = expired.map((c) => c.id);
    if (ids.length > 0) {
      await prisma.coupon.deleteMany({
        where: { id: { in: ids } },
      });
      await Promise.all(
        expired.map((c) =>
          deleteCouponImages(c.privateImageFile, c.previewImagePath)
        )
      );
    }

    return NextResponse.json({ deletedCount: ids.length });
  } catch (err) {
    console.error("DELETE /api/coupons/expired error:", err);
    return NextResponse.json(
      { error: "Erreur lors de la suppression des coupons expirés." },
      { status: 500 }
    );
  }
}

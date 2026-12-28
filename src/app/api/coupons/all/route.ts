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

  try {
    const all = await prisma.coupon.findMany({
      select: { id: true, privateImageFile: true, previewImagePath: true },
    });

    const result = await prisma.coupon.deleteMany({});

    await Promise.all(
      all.map((c) => deleteCouponImages(c.privateImageFile, c.previewImagePath))
    );

    return NextResponse.json({ deletedCount: result.count });
  } catch (err) {
    console.error("DELETE /api/coupons/all error:", err);
    return NextResponse.json(
      { error: "Erreur lors de la suppression globale des coupons." },
      { status: 500 }
    );
  }
}

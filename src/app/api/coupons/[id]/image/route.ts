import fs from "fs/promises";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive } from "@/lib/auth";
import {
  getPrivateCouponPath,
  getMimeTypeFromFilename,
} from "@/lib/image-blur";

/**
 * Route API protégée qui sert la capture d'écran HD originale.
 * L'image n'est JAMAIS dans /public : elle n'est retournée qu'après
 * vérification serveur des droits de l'utilisateur (Admin, Gratuit,
 * Coupon déjà Validé, Abonné VIP actif, ou acheteur du Match Unique).
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const coupon = await prisma.coupon.findUnique({ where: { id } });

    if (!coupon) {
      return NextResponse.json({ error: "Coupon introuvable." }, { status: 404 });
    }

    const user = await getCurrentUser();
    const isAdmin = user?.role === "ADMIN";
    const userIsVip = isVipActive(user?.vipExpiresAt);

    let hasPurchased = false;
    if (user && coupon.accessType === "SINGLE") {
      const purchase = await prisma.couponPurchase.findUnique({
        where: { userId_couponId: { userId: user.id, couponId: coupon.id } },
      });
      hasPurchased = Boolean(purchase);
    }

    const allowed =
      isAdmin ||
      coupon.accessType === "FREE" ||
      coupon.status === "WON" ||
      userIsVip ||
      (coupon.accessType === "SINGLE" && hasPurchased);

    if (!allowed) {
      return NextResponse.json(
        { error: "Accès refusé. Débloquez ce coupon ou passez VIP." },
        { status: 403 }
      );
    }

    const filePath = getPrivateCouponPath(coupon.privateImageFile);
    const fileBuffer = await fs.readFile(filePath);
    const contentType = getMimeTypeFromFilename(coupon.privateImageFile);

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch (err) {
    console.error("GET /api/coupons/[id]/image error:", err);
    return NextResponse.json(
      { error: "Capture d'écran introuvable sur le serveur." },
      { status: 404 }
    );
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive, requireAdmin } from "@/lib/auth";
import { deleteCouponImages } from "@/lib/image-blur";
import { isCouponExpired } from "@/lib/coupons";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const isUnlocked =
    isAdmin ||
    coupon.accessType === "FREE" ||
    coupon.status === "WON" ||
    userIsVip ||
    (coupon.accessType === "SINGLE" && hasPurchased);

  return NextResponse.json({
    coupon: {
      id: coupon.id,
      title: coupon.title,
      sport: coupon.sport,
      competition: coupon.competition,
      odds: coupon.odds,
      confidence: coupon.confidence,
      accessType: coupon.accessType,
      priceFcfa: coupon.priceFcfa,
      status: coupon.status,
      note: coupon.note,
      bookmakerCode: isUnlocked ? coupon.bookmakerCode : null,
      kickoffAt: coupon.kickoffAt,
      isFeatured: coupon.isFeatured,
      isExpired: isCouponExpired(coupon),
      createdAt: coupon.createdAt,
      isUnlocked,
      previewImageUrl: `/api/coupons/${coupon.id}/preview`,
      hdImageUrl: isUnlocked ? `/api/coupons/${coupon.id}/image` : null,
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();

  const updateData: Record<string, unknown> = {};
  if (body.status && ["PENDING", "WON", "LOST"].includes(body.status)) {
    updateData.status = body.status;
  }
  if (typeof body.isFeatured === "boolean") {
    updateData.isFeatured = body.isFeatured;
  }
  if (typeof body.title === "string" && body.title.trim()) {
    updateData.title = body.title.trim();
  }
  if (typeof body.odds === "string" && body.odds.trim()) {
    updateData.odds = body.odds.trim();
  }
  if (typeof body.priceFcfa === "number") {
    updateData.priceFcfa = Math.max(0, Math.round(body.priceFcfa));
  }

  const updated = await prisma.coupon.update({
    where: { id },
    data: updateData,
  });

  return NextResponse.json({ coupon: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Coupon introuvable." }, { status: 404 });
  }

  await prisma.coupon.delete({ where: { id } });
  await deleteCouponImages(existing.privateImageFile, existing.previewImagePath);

  return NextResponse.json({ ok: true });
}

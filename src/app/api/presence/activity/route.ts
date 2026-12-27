import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const body = await request.json();
    const rawType = String(body.eventType || "COUPON_VIEW").toUpperCase();
    const eventType = ["COUPON_VIEW", "COUPON_COPY"].includes(rawType)
      ? rawType
      : "COUPON_VIEW";
    const couponTitle = String(body.couponTitle || "Coupon").trim().slice(0, 120);
    const couponCode = String(body.couponCode || "").trim().slice(0, 40);
    const odds = String(body.odds || "").trim().slice(0, 20);
    const path = String(body.path || "/coupons").trim().slice(0, 120);

    const suffix = [
      odds ? `Cote ${odds}` : "",
      couponCode ? `Code ${couponCode}` : "",
    ]
      .filter(Boolean)
      .join(" · ");

    const actionText =
      eventType === "COUPON_COPY"
        ? `En train de prendre un coupon : code copié (${couponTitle}${suffix ? ` — ${suffix}` : ""})`
        : `En train de prendre un coupon : capture ouverte (${couponTitle}${suffix ? ` — ${suffix}` : ""})`;

    const now = new Date();

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isOnline: true,
        lastSeenAt: now,
        currentPath: path,
        currentAction: actionText,
      },
    });

    if (user.role !== "ADMIN") {
      await prisma.userActivityLog.create({
        data: {
          userId: user.id,
          eventType,
          detail: actionText,
          path,
        },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/presence/activity error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

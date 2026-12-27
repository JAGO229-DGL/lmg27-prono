import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive, requireAdmin } from "@/lib/auth";
import { saveCouponScreenshot } from "@/lib/image-blur";
import { isCouponExpired, isCouponScheduled } from "@/lib/coupons";
import { sendPushToActiveVips } from "@/lib/web-push";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type"); // VIP | SINGLE | FREE
    const status = searchParams.get("status"); // PENDING | WON | LOST
    const includeExpired = searchParams.get("includeExpired") === "true";

    const user = await getCurrentUser();
    const userIsAdmin = user?.role === "ADMIN";
    const userIsVip = isVipActive(user?.vipExpiresAt);

    let purchasedIds = new Set<string>();
    if (user) {
      const purchases = await prisma.couponPurchase.findMany({
        where: { userId: user.id },
        select: { couponId: true },
      });
      purchasedIds = new Set(purchases.map((p) => p.couponId));
    }

    const coupons = await prisma.coupon.findMany({
      where: {
        ...(type && ["VIP", "SINGLE", "FREE"].includes(type)
          ? { accessType: type }
          : {}),
        ...(status && ["PENDING", "WON", "LOST"].includes(status)
          ? { status }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }],
    });

    const visibleCoupons =
      userIsAdmin && includeExpired
        ? coupons
        : coupons.filter((c) => !isCouponExpired(c) && !isCouponScheduled(c));

    const data = visibleCoupons.map((c) => {
      const isUnlocked =
        userIsAdmin ||
        c.accessType === "FREE" ||
        c.status === "WON" ||
        userIsVip ||
        (c.accessType === "SINGLE" && purchasedIds.has(c.id));

      return {
        id: c.id,
        title: c.title,
        sport: c.sport,
        competition: c.competition,
        odds: c.odds,
        confidence: c.confidence,
        riskLevel: c.riskLevel,
        bookmaker: c.bookmaker,
        stakePercent: c.stakePercent,
        accessType: c.accessType,
        priceFcfa: c.priceFcfa,
        status: c.status,
        matches: c.matches,
        note: c.note,
        bookmakerCode: isUnlocked ? c.bookmakerCode : null,
        kickoffAt: c.kickoffAt,
        publishAt: c.publishAt,
        isFeatured: c.isFeatured,
        isExpired: isCouponExpired(c),
        isScheduled: isCouponScheduled(c),
        createdAt: c.createdAt,
        isUnlocked,
        previewImageUrl: `/api/coupons/${c.id}/preview`,
        hdImageUrl: isUnlocked ? `/api/coupons/${c.id}/image` : null,
      };
    });

    return NextResponse.json({ coupons: data });
  } catch (err) {
    console.error("GET /api/coupons error:", err);
    return NextResponse.json(
      { error: "Erreur lors du chargement des coupons." },
      { status: 500 }
    );
  }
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
    const sport = String(formData.get("sport") || "Football").trim();
    const competition = String(
      formData.get("competition") || "Multi-Ligues"
    ).trim();
    const odds = String(formData.get("odds") || "").trim();
    const confidence = Math.min(
      100,
      Math.max(1, Number(formData.get("confidence") || 85))
    );
    const riskLevelRaw = String(formData.get("riskLevel") || "SAFE").toUpperCase();
    const riskLevel = ["SAFE", "MEDIUM", "HIGH_ODDS", "LIVE"].includes(riskLevelRaw)
      ? riskLevelRaw
      : "SAFE";
    const bookmaker = String(formData.get("bookmaker") || "1xBet").trim() || "1xBet";
    const stakePercent = String(formData.get("stakePercent") || "3").trim() || "3";
    const accessType = String(formData.get("accessType") || "VIP").toUpperCase();
    const rawPrice = Number(formData.get("priceFcfa") || 0);
    const matches = String(formData.get("matches") || "").trim() || null;
    const note = String(formData.get("note") || "").trim() || null;
    const bookmakerCode =
      String(formData.get("bookmakerCode") || "").trim() || null;
    const kickoffRaw = String(formData.get("kickoffAt") || "").trim();
    const publishRaw = String(formData.get("publishAt") || "").trim();
    const isFeatured = String(formData.get("isFeatured") || "false") === "true";

    if (!title || !odds) {
      return NextResponse.json(
        { error: "Le titre et la cote totale sont obligatoires." },
        { status: 400 }
      );
    }

    if (!["VIP", "SINGLE", "FREE"].includes(accessType)) {
      return NextResponse.json(
        { error: "Type d'accès invalide (VIP, SINGLE ou FREE)." },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Veuillez joindre une capture d'écran du coupon." },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "La capture d'écran ne doit pas dépasser 10 Mo." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { privateImageFile, previewImagePath } = await saveCouponScreenshot(
      buffer,
      file.name || "coupon.png",
      file.type
    );

    const priceFcfa =
      accessType === "SINGLE" ? Math.max(100, Math.round(rawPrice || 1000)) : 0;

    const coupon = await prisma.coupon.create({
      data: {
        title,
        sport,
        competition,
        odds,
        confidence,
        riskLevel,
        bookmaker,
        stakePercent,
        accessType,
        priceFcfa,
        status: "PENDING",
        matches,
        note,
        bookmakerCode,
        kickoffAt: kickoffRaw ? new Date(kickoffRaw) : null,
        publishAt: publishRaw ? new Date(publishRaw) : null,
        isFeatured,
        privateImageFile,
        previewImagePath,
        authorId: admin.id,
      },
    });

    // Notification Push automatique sur les téléphones des abonnés VIP lors d'un nouveau coupon VIP
    if (accessType === "VIP" && !isCouponScheduled(coupon)) {
      sendPushToActiveVips({
        title: "👑 Nouveau coupon VIP LMG 27 !",
        body: `${coupon.title} · Cote ${coupon.odds} (${coupon.bookmaker}). Ouvrez vite avant le coup d'envoi !`,
        url: "/coupons?tab=vip",
        tag: `lmg27-vip-coupon-${coupon.id}`,
      }).catch((e) => console.error("VIP coupon push error:", e));
    }

    return NextResponse.json({ coupon }, { status: 201 });
  } catch (err) {
    console.error("POST /api/coupons error:", err);
    return NextResponse.json(
      { error: "Erreur lors de la publication du coupon." },
      { status: 500 }
    );
  }
}

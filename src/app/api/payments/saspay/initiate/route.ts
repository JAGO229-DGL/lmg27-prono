import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  createSasPayCheckoutSession,
  generateTransactionRef,
} from "@/lib/saspay";
import { isCouponExpired } from "@/lib/coupons";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Connectez-vous ou créez un compte avant de payer." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const type = String(body.type || "").toUpperCase(); // "VIP" | "SINGLE"
    const country = String(
      body.country || process.env.SASPAY_COUNTRY || "BJ"
    )
      .trim()
      .toUpperCase()
      .slice(0, 2);
    const phoneNumber = String(body.phoneNumber || user.phone || "").trim();

    if (!["VIP", "SINGLE"].includes(type)) {
      return NextResponse.json(
        { error: "Type de commande invalide." },
        { status: 400 }
      );
    }

    let amountFcfa = 0;
    let description = "";
    let vipPlanId: string | null = null;
    let couponId: string | null = null;

    if (type === "VIP") {
      const planSlugOrId = String(body.planSlug || body.vipPlanId || "");
      const plan = await prisma.vipPlan.findFirst({
        where: {
          OR: [{ slug: planSlugOrId }, { id: planSlugOrId }],
          isActive: true,
        },
      });
      if (!plan) {
        return NextResponse.json(
          { error: "Formule VIP introuvable." },
          { status: 404 }
        );
      }
      amountFcfa = plan.priceFcfa;
      description = `Abonnement ${plan.name} - LMG 27 Prono`;
      vipPlanId = plan.id;
    } else {
      const targetCouponId = String(body.couponId || "");
      const coupon = await prisma.coupon.findUnique({
        where: { id: targetCouponId },
      });
      if (!coupon || coupon.accessType !== "SINGLE") {
        return NextResponse.json(
          { error: "Match Unique introuvable." },
          { status: 404 }
        );
      }

      if (coupon.status !== "PENDING" || isCouponExpired(coupon)) {
        return NextResponse.json(
          {
            error:
              "Ce match a déjà commencé ou est terminé — il n'est plus disponible à l'achat.",
          },
          { status: 410 }
        );
      }

      const alreadyOwned = await prisma.couponPurchase.findUnique({
        where: { userId_couponId: { userId: user.id, couponId: coupon.id } },
      });
      if (alreadyOwned) {
        return NextResponse.json(
          { error: "Vous avez déjà débloqué ce match !" },
          { status: 409 }
        );
      }

      amountFcfa = coupon.priceFcfa;
      description = `Match Unique : ${coupon.title} - LMG 27 Prono`;
      couponId = coupon.id;
    }

    const reference = generateTransactionRef();
    const currency = (process.env.SASPAY_CURRENCY || "XOF").toUpperCase();

    // Déterminer automatiquement l'URL publique du site (NEXT_PUBLIC_APP_URL ou origin de la requête)
    const reqOrigin = new URL(request.url).origin;
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || reqOrigin).replace(
      /\/+$/,
      ""
    );

    const transaction = await prisma.transaction.create({
      data: {
        reference,
        userId: user.id,
        type,
        vipPlanId,
        couponId,
        amountFcfa,
        currency,
        provider: "SASPAY",
        operator: country || "SASPAY_CHECKOUT",
        phoneNumber: phoneNumber || "SasPay Checkout",
        status: "PENDING",
      },
    });

    if (phoneNumber && !user.phone) {
      await prisma.user.update({
        where: { id: user.id },
        data: { phone: phoneNumber },
      });
    }

    const gateway = await createSasPayCheckoutSession({
      reference,
      amountFcfa,
      currency,
      country,
      description,
      customerEmail: user.email,
      customerName: user.name,
      customerPhone: phoneNumber || undefined,
      returnUrl: `${appUrl}/checkout/retour?ref=${encodeURIComponent(reference)}`,
      metadata: {
        user_id: user.id,
        order_type: type,
        vip_plan_id: vipPlanId,
        coupon_id: couponId,
      },
    });

    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { externalReference: gateway.sessionId },
    });

    return NextResponse.json({
      transaction: {
        id: transaction.id,
        reference: transaction.reference,
        amountFcfa: transaction.amountFcfa,
        currency: transaction.currency,
        status: transaction.status,
      },
      gateway,
    });
  } catch (err) {
    console.error("SasPay initiate error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Impossible d'initier la session de paiement SasPay.",
      },
      { status: 500 }
    );
  }
}

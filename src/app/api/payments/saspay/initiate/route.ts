import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  generateTransactionRef,
  initiateSasPayPayment,
  MOBILE_OPERATORS,
  SasPayOperator,
} from "@/lib/saspay";

const VALID_OPERATORS = new Set(MOBILE_OPERATORS.map((o) => o.id));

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
    const operator = String(body.operator || "").toUpperCase() as SasPayOperator;
    const phoneNumber = String(body.phoneNumber || "").trim();

    if (!["VIP", "SINGLE"].includes(type)) {
      return NextResponse.json(
        { error: "Type de commande invalide." },
        { status: 400 }
      );
    }
    if (!VALID_OPERATORS.has(operator)) {
      return NextResponse.json(
        { error: "Opérateur Mobile Money non reconnu." },
        { status: 400 }
      );
    }
    if (phoneNumber.replace(/\D/g, "").length < 8) {
      return NextResponse.json(
        { error: "Veuillez saisir un numéro Mobile Money valide (8 chiffres min.)." },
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
          { error: "Coupon Match Unique introuvable." },
          { status: 404 }
        );
      }

      const alreadyOwned = await prisma.couponPurchase.findUnique({
        where: { userId_couponId: { userId: user.id, couponId: coupon.id } },
      });
      if (alreadyOwned) {
        return NextResponse.json(
          { error: "Vous avez déjà débloqué ce coupon !" },
          { status: 409 }
        );
      }

      amountFcfa = coupon.priceFcfa;
      description = `Match Unique : ${coupon.title} - LMG 27 Prono`;
      couponId = coupon.id;
    }

    const reference = generateTransactionRef();
    const currency = process.env.SASPAY_CURRENCY || "XOF";
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    ).replace(/\/+$/, "");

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
        operator,
        phoneNumber,
        status: "PENDING",
      },
    });

    // Mettre à jour le numéro de téléphone du profil si vide
    if (!user.phone) {
      await prisma.user.update({
        where: { id: user.id },
        data: { phone: phoneNumber },
      });
    }

    const gateway = await initiateSasPayPayment({
      reference,
      amountFcfa,
      currency,
      operator,
      phoneNumber,
      description,
      customerEmail: user.email,
      callbackUrl: `${appUrl}/api/payments/saspay/webhook`,
      returnUrl: `${appUrl}/compte?paid=${reference}`,
    });

    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { externalReference: gateway.externalReference },
    });

    return NextResponse.json({
      transaction: {
        id: transaction.id,
        reference: transaction.reference,
        amountFcfa: transaction.amountFcfa,
        currency: transaction.currency,
        operator: transaction.operator,
        phoneNumber: transaction.phoneNumber,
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
            : "Impossible d'initier le paiement SasPay.",
      },
      { status: 500 }
    );
  }
}

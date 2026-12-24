import crypto from "crypto";
import { prisma } from "./prisma";

export type SasPayOperator =
  | "MTN_MOMO"
  | "MOOV_MONEY"
  | "CELTIIS_CASH"
  | "ORANGE_MONEY"
  | "WAVE";

export const MOBILE_OPERATORS: {
  id: SasPayOperator;
  name: string;
  shortName: string;
  accent: string;
  badgeBg: string;
  hint: string;
}[] = [
  {
    id: "MTN_MOMO",
    name: "MTN MoMo",
    shortName: "MTN MoMo",
    accent: "#FFCC00",
    badgeBg: "bg-yellow-500/15 border-yellow-400/40 text-yellow-300",
    hint: "Confirmation directe sur votre mobile MTN",
  },
  {
    id: "MOOV_MONEY",
    name: "Moov Money (Flooz)",
    shortName: "Moov Money",
    accent: "#0066CC",
    badgeBg: "bg-blue-500/15 border-blue-400/40 text-blue-300",
    hint: "Confirmation rapide par menu USSD",
  },
  {
    id: "CELTIIS_CASH",
    name: "Celtiis Cash",
    shortName: "Celtiis Cash",
    accent: "#00B894",
    badgeBg: "bg-emerald-500/15 border-emerald-400/40 text-emerald-300",
    hint: "Paiement instantané Celtiis",
  },
  {
    id: "ORANGE_MONEY",
    name: "Orange Money",
    shortName: "Orange Money",
    accent: "#FF7900",
    badgeBg: "bg-orange-500/15 border-orange-400/40 text-orange-300",
    hint: "Validation par code OTP ou USSD",
  },
  {
    id: "WAVE",
    name: "Wave Mobile Money",
    shortName: "Wave",
    accent: "#1DC4FF",
    badgeBg: "bg-sky-500/15 border-sky-400/40 text-sky-300",
    hint: "Validation instantanée depuis l'app Wave",
  },
];

export function isSasPaySandbox(): boolean {
  return (process.env.SASPAY_MODE || "sandbox").toLowerCase() !== "production";
}

export function generateTransactionRef(): string {
  const random = crypto.randomBytes(4).toString("hex").toUpperCase();
  const stamp = Date.now().toString().slice(-5);
  return `LMG27-${stamp}-${random}`;
}

export interface SasPayInitiateInput {
  reference: string;
  amountFcfa: number;
  currency: string;
  operator: SasPayOperator;
  phoneNumber: string;
  description: string;
  customerEmail: string;
  callbackUrl: string;
  returnUrl: string;
}

export interface SasPayInitiateResult {
  mode: "sandbox" | "production";
  externalReference: string;
  paymentUrl?: string;
  instructions: string;
}

/**
 * Initialise une demande de paiement Mobile Money auprès de SasPay.
 * - En mode SANDBOX : simule l'initiation et retourne les instructions de validation locale.
 * - En mode PRODUCTION : appelle l'API REST SasPay avec vos clés configurées dans .env.
 */
export async function initiateSasPayPayment(
  input: SasPayInitiateInput
): Promise<SasPayInitiateResult> {
  if (isSasPaySandbox()) {
    return {
      mode: "sandbox",
      externalReference: `SBX-${input.reference}`,
      instructions: `Mode Sandbox SasPay actif : validez le paiement de ${input.amountFcfa.toLocaleString("fr-FR")} FCFA (${input.operator}) pour débloquer instantanément votre accès.`,
    };
  }

  const baseUrl = (process.env.SASPAY_BASE_URL || "").replace(/\/+$/, "");
  const apiKey = process.env.SASPAY_API_KEY || "";
  const apiSecret = process.env.SASPAY_API_SECRET || "";

  if (!baseUrl || !apiKey) {
    throw new Error(
      "Configuration SasPay incomplète : renseignez SASPAY_BASE_URL et SASPAY_API_KEY dans .env."
    );
  }

  const response = await fetch(`${baseUrl}/payments/initiate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...(apiSecret ? { "X-SasPay-Secret": apiSecret } : {}),
    },
    body: JSON.stringify({
      reference: input.reference,
      amount: input.amountFcfa,
      currency: input.currency,
      channel: "mobile_money",
      operator: input.operator,
      customer_phone: input.phoneNumber,
      customer_email: input.customerEmail,
      description: input.description,
      webhook_url: input.callbackUrl,
      return_url: input.returnUrl,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Erreur SasPay (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as {
    transaction_id?: string;
    reference?: string;
    payment_url?: string;
    message?: string;
  };

  return {
    mode: "production",
    externalReference: data.transaction_id || data.reference || input.reference,
    paymentUrl: data.payment_url,
    instructions:
      data.message ||
      "Confirmez la notification Mobile Money reçue sur votre téléphone.",
  };
}

/**
 * Vérifie la signature HMAC-SHA256 d'un webhook SasPay en production.
 */
export function verifySasPayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.SASPAY_WEBHOOK_SECRET;
  if (!secret) {
    return isSasPaySandbox();
  }
  if (!signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const provided = signatureHeader.replace(/^sha256=/i, "").trim();
  if (expected.length !== provided.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(expected, "utf8"),
    Buffer.from(provided, "utf8")
  );
}

/**
 * Active automatiquement l'abonnement VIP ou débloque le Match Unique
 * dès qu'une transaction SasPay est confirmée ("PAID").
 * Opération idempotente : sans risque si le webhook arrive deux fois.
 */
export async function fulfillPaidTransaction(
  transactionId: string,
  externalReference?: string,
  rawPayload?: string
) {
  return prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.findUnique({
      where: { id: transactionId },
      include: {
        vipPlan: true,
        coupon: true,
        user: true,
      },
    });

    if (!transaction) {
      throw new Error("Transaction introuvable");
    }

    if (transaction.status === "PAID") {
      return { transaction, alreadyFulfilled: true };
    }

    const updatedTx = await tx.transaction.update({
      where: { id: transaction.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        ...(externalReference ? { externalReference } : {}),
        ...(rawPayload ? { rawPayload } : {}),
      },
    });

    if (transaction.type === "VIP" && transaction.vipPlan) {
      const now = new Date();
      const currentExp =
        transaction.user.vipExpiresAt &&
        transaction.user.vipExpiresAt.getTime() > now.getTime()
          ? transaction.user.vipExpiresAt
          : now;

      const newExpiry = new Date(
        currentExp.getTime() +
          transaction.vipPlan.durationDays * 24 * 60 * 60 * 1000
      );

      await tx.user.update({
        where: { id: transaction.userId },
        data: { vipExpiresAt: newExpiry },
      });
    } else if (transaction.type === "SINGLE" && transaction.couponId) {
      await tx.couponPurchase.upsert({
        where: {
          userId_couponId: {
            userId: transaction.userId,
            couponId: transaction.couponId,
          },
        },
        create: {
          userId: transaction.userId,
          couponId: transaction.couponId,
          transactionId: transaction.id,
        },
        update: {
          transactionId: transaction.id,
        },
      });
    }

    return { transaction: updatedTx, alreadyFulfilled: false };
  });
}

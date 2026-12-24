import crypto from "crypto";
import { prisma } from "./prisma";

export const SASPAY_COUNTRIES = [
  { code: "BJ", label: "Bénin (+229)" },
  { code: "CI", label: "Côte d'Ivoire (+225)" },
  { code: "TG", label: "Togo (+228)" },
  { code: "SN", label: "Sénégal (+221)" },
  { code: "BF", label: "Burkina Faso (+226)" },
  { code: "ML", label: "Mali (+223)" },
  { code: "CM", label: "Cameroun (+237)" },
  { code: "NE", label: "Niger (+227)" },
] as const;

export type SasPayMode = "live" | "sandbox" | "local_mock";

/**
 * Détecte automatiquement l'environnement SasPay à partir de SASPAY_API_KEY :
 * - sk_live_...  -> Production (https://api.saspay.me/api/v1)
 * - sk_test_...  -> Sandbox réel SasPay (https://sandbox-api.saspay.me/api/v1)
 * - vide         -> Simulateur local de développement (aucune clé configurée)
 */
export function getSasPayMode(): SasPayMode {
  const key = (process.env.SASPAY_API_KEY || "").trim();
  if (!key) return "local_mock";
  if (key.startsWith("sk_live_")) return "live";
  if (key.startsWith("sk_test_")) return "sandbox";
  const modeEnv = (process.env.SASPAY_MODE || "").toLowerCase();
  return modeEnv === "production" || modeEnv === "live" ? "live" : "sandbox";
}

export function isSasPaySandbox(): boolean {
  return getSasPayMode() !== "live";
}

export function isLocalMockMode(): boolean {
  return getSasPayMode() === "local_mock";
}

export function getSasPayBaseUrl(): string {
  const override = (process.env.SASPAY_BASE_URL || "").trim();
  if (override && !override.includes("api.saspay.com")) {
    return override.replace(/\/+$/, "");
  }
  return getSasPayMode() === "live"
    ? "https://api.saspay.me/api/v1"
    : "https://sandbox-api.saspay.me/api/v1";
}

export function generateTransactionRef(): string {
  const random = crypto.randomBytes(4).toString("hex").toUpperCase();
  const stamp = Date.now().toString().slice(-5);
  return `LMG27-${stamp}-${random}`;
}

export interface SasPayCheckoutInput {
  reference: string;
  amountFcfa: number;
  currency: string;
  country?: string;
  description: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  returnUrl: string;
  metadata?: Record<string, unknown>;
}

export interface SasPayCheckoutResult {
  mode: SasPayMode;
  sessionId: string;
  checkoutUrl?: string;
  instructions: string;
}

/**
 * Crée une session de checkout hébergé officielle sur SasPay :
 * POST /checkout-sessions/
 * Retourne `checkout_url` vers lequel rediriger le client.
 */
export async function createSasPayCheckoutSession(
  input: SasPayCheckoutInput
): Promise<SasPayCheckoutResult> {
  const mode = getSasPayMode();

  if (mode === "local_mock") {
    return {
      mode: "local_mock",
      sessionId: `MOCK-${input.reference}`,
      instructions: `Aucune clé SASPAY_API_KEY n'est encore configurée : utilisez les boutons ci-dessous pour simuler le paiement de ${input.amountFcfa.toLocaleString("fr-FR")} FCFA.`,
    };
  }

  const apiKey = (process.env.SASPAY_API_KEY || "").trim();
  const baseUrl = getSasPayBaseUrl();

  const payload: Record<string, unknown> = {
    amount: Number(input.amountFcfa).toFixed(2),
    currency: (input.currency || "XOF").toUpperCase(),
    description: input.description,
    customer_email: input.customerEmail,
    customer_name: input.customerName || "Client LMG 27",
    return_url: input.returnUrl,
    metadata: {
      lmg_reference: input.reference,
      ...(input.metadata || {}),
    },
  };

  if (input.country && input.country.length === 2) {
    payload.country = input.country.toUpperCase();
  }
  if (input.customerPhone && input.customerPhone.trim()) {
    payload.customer_phone = input.customerPhone.trim();
  }

  const response = await fetch(`${baseUrl}/checkout-sessions/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const text = await response.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    // non-json error
  }

  if (!response.ok) {
    const msg =
      (typeof json.message === "string" && json.message) ||
      (typeof json.detail === "string" && json.detail) ||
      text.slice(0, 200) ||
      `Erreur SasPay HTTP ${response.status}`;
    throw new Error(`SasPay (${response.status}) : ${msg}`);
  }

  // Gère aussi bien une enveloppe { data: {...} } qu'une réponse directe {...}
  const session = (
    json.data && typeof json.data === "object" ? json.data : json
  ) as {
    id?: string;
    checkout_url?: string;
  };

  if (!session.id || !session.checkout_url) {
    throw new Error("Réponse SasPay inattendue : checkout_url manquant.");
  }

  return {
    mode,
    sessionId: session.id,
    checkoutUrl: session.checkout_url,
    instructions: "Redirection vers la page de paiement sécurisée SasPay...",
  };
}

export interface SasPaySessionStatus {
  id: string;
  status: string; // "PENDING" | "PAID" | "CANCELLED" | "EXPIRED"
  transactionId?: string | null;
  transactionStatus?: string | null; // "SUCCESS" | "FAILED" | "PENDING"
  transactionReference?: string | null;
}

/**
 * Interroge le statut réel d'une session de checkout directement auprès de SasPay :
 * GET /checkout-sessions/{id}/status/
 */
export async function getSasPayCheckoutStatus(
  sessionId: string
): Promise<SasPaySessionStatus | null> {
  if (getSasPayMode() === "local_mock" || sessionId.startsWith("MOCK-")) {
    return null;
  }

  const apiKey = (process.env.SASPAY_API_KEY || "").trim();
  const baseUrl = getSasPayBaseUrl();

  const res = await fetch(
    `${baseUrl}/checkout-sessions/${encodeURIComponent(sessionId)}/status/`,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  if (!res.ok) return null;

  const json = (await res.json()) as Record<string, unknown>;
  const data = (
    json.data && typeof json.data === "object" ? json.data : json
  ) as {
    id?: string;
    status?: string;
    transaction_id?: string | null;
    transaction_status?: string | null;
    transaction_reference?: string | null;
  };

  return {
    id: data.id || sessionId,
    status: String(data.status || "PENDING").toUpperCase(),
    transactionId: data.transaction_id ?? null,
    transactionStatus: data.transaction_status
      ? String(data.transaction_status).toUpperCase()
      : null,
    transactionReference: data.transaction_reference ?? null,
  };
}

/**
 * Vérification officielle de la signature Webhook SasPay :
 * - Contrôle d'âge : |now - X-Webhook-Timestamp| <= 300 secondes
 * - Signature HMAC-SHA256 sur `${timestamp}.${rawBody}` comparée en temps constant
 */
export function verifySasPayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  timestampHeader: string | null
): boolean {
  const secret = (process.env.SASPAY_WEBHOOK_SECRET || "").trim();
  if (!secret) {
    return getSasPayMode() === "local_mock";
  }
  if (!signatureHeader || !timestampHeader) return false;

  const ts = Number(timestampHeader);
  if (!Number.isFinite(ts)) return false;

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - ts) > 300) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestampHeader}.${rawBody}`)
    .digest("hex");

  const provided = signatureHeader.trim().toLowerCase();
  if (expected.length !== provided.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(expected, "utf8"),
    Buffer.from(provided, "utf8")
  );
}

/**
 * Active automatiquement l'abonnement VIP ou débloque le Match Unique
 * dès qu'une transaction SasPay est confirmée ("PAID").
 * Opération idempotente : sans risque si le webhook + retour arrivent tous les deux.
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

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  fulfillPaidTransaction,
  verifySasPayWebhookSignature,
} from "@/lib/saspay";

/**
 * Webhook de production SasPay.
 * À renseigner dans votre tableau de bord SasPay :
 * https://votre-domaine.com/api/payments/saspay/webhook
 */
export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature =
      request.headers.get("x-saspay-signature") ||
      request.headers.get("x-signature");

    if (!verifySasPayWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Signature webhook invalide." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as {
      reference?: string;
      transaction_id?: string;
      status?: string;
    };

    const reference = payload.reference;
    if (!reference) {
      return NextResponse.json(
        { error: "Champ reference manquant." },
        { status: 400 }
      );
    }

    const tx = await prisma.transaction.findUnique({ where: { reference } });
    if (!tx) {
      return NextResponse.json(
        { error: "Transaction inconnue." },
        { status: 404 }
      );
    }

    const normalizedStatus = String(payload.status || "").toUpperCase();
    if (["PAID", "SUCCESS", "SUCCESSFUL", "COMPLETED"].includes(normalizedStatus)) {
      await fulfillPaidTransaction(tx.id, payload.transaction_id, rawBody);
      return NextResponse.json({ received: true, fulfilled: true });
    }

    if (["FAILED", "CANCELLED", "EXPIRED"].includes(normalizedStatus)) {
      await prisma.transaction.update({
        where: { id: tx.id },
        data: {
          status: normalizedStatus === "CANCELLED" ? "CANCELLED" : "FAILED",
          rawPayload: rawBody,
        },
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("SasPay webhook error:", err);
    return NextResponse.json(
      { error: "Erreur de traitement du webhook." },
      { status: 500 }
    );
  }
}

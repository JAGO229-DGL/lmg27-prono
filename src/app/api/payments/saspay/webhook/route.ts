import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  fulfillPaidTransaction,
  getSasPayCheckoutStatus,
  verifySasPayWebhookSignature,
} from "@/lib/saspay";

/**
 * Webhook officiel SasPay (https://docs.saspay.me/api-reference/webhooks)
 * URL à configurer dans le tableau de bord SasPay -> Développeurs -> Webhooks :
 *   https://votre-domaine/api/payments/saspay/webhook
 * Abonnements recommandés :
 *   - transaction.success
 *   - transaction.failed
 *   - transaction.cancelled
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "lmg27-prono-saspay-webhook",
  });
}

export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature");
    const timestamp = request.headers.get("x-webhook-timestamp");
    const eventHeader = request.headers.get("x-webhook-event");

    // Probe de disponibilité envoyé par SasPay à la création de l'endpoint
    if (!rawBody.trim()) {
      return NextResponse.json({ received: true, ok: true });
    }

    let parsedProbe: { event?: string } = {};
    try {
      parsedProbe = JSON.parse(rawBody) as { event?: string };
    } catch {
      return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
    }

    const probeEvent = String(
      parsedProbe.event || eventHeader || ""
    ).toLowerCase();

    if (
      probeEvent === "webhook.test" &&
      !(process.env.SASPAY_WEBHOOK_SECRET || "").trim()
    ) {
      return NextResponse.json({ received: true, test: true });
    }

    if (!verifySasPayWebhookSignature(rawBody, signature, timestamp)) {
      return NextResponse.json(
        { error: "Signature webhook SasPay invalide." },
        { status: 401 }
      );
    }

    const payload = parsedProbe as {
      event?: string;
      data?: {
        id?: string;
        reference?: string;
        status?: string;
        msisdn?: string;
        network?: string;
        metadata?: { lmg_reference?: string };
      };
    };

    const eventType = String(payload.event || eventHeader || "").toLowerCase();

    // Event de test déclenché depuis le tableau de bord SasPay
    if (eventType === "webhook.test") {
      return NextResponse.json({ received: true, test: true });
    }

    const data = payload.data || {};
    const lmgRef = data.metadata?.lmg_reference;

    // 1. Recherche directe par référence interne ou référence externe
    let tx = lmgRef
      ? await prisma.transaction.findUnique({ where: { reference: lmgRef } })
      : null;

    if (!tx && data.reference) {
      tx = await prisma.transaction.findFirst({
        where: {
          OR: [
            { reference: data.reference },
            { externalReference: data.reference },
          ],
        },
      });
    }

    if (!tx && data.id) {
      tx = await prisma.transaction.findFirst({
        where: { externalReference: data.id },
      });
    }

    // 2. Fallback robuste : pour les Checkout Sessions, l'ID de transaction SasPay
    //    n'est connu qu'une fois le paiement soumis. On vérifie les sessions PENDING récentes.
    if (!tx && (data.id || data.reference)) {
      const recentPending = await prisma.transaction.findMany({
        where: {
          status: "PENDING",
          externalReference: { not: null },
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
        orderBy: { createdAt: "desc" },
        take: 15,
      });

      for (const candidate of recentPending) {
        if (!candidate.externalReference) continue;
        const remote = await getSasPayCheckoutStatus(
          candidate.externalReference
        );
        if (!remote) continue;

        const matchesTxn =
          (data.id && remote.transactionId === data.id) ||
          (data.reference && remote.transactionReference === data.reference);

        if (matchesTxn) {
          tx = candidate;
          break;
        }
      }
    }

    if (!tx) {
      return NextResponse.json({ received: true, matched: false });
    }

    const isSuccess =
      eventType === "transaction.success" ||
      String(data.status || "").toUpperCase() === "SUCCESS";
    const isFailed =
      eventType === "transaction.failed" ||
      eventType === "transaction.cancelled" ||
      ["FAILED", "CANCELLED"].includes(String(data.status || "").toUpperCase());

    if (isSuccess) {
      if (data.network || data.msisdn) {
        await prisma.transaction.update({
          where: { id: tx.id },
          data: {
            ...(data.network ? { operator: data.network.toUpperCase() } : {}),
            ...(data.msisdn ? { phoneNumber: data.msisdn } : {}),
          },
        });
      }
      await fulfillPaidTransaction(tx.id, tx.externalReference || data.id, rawBody);
      return NextResponse.json({ received: true, fulfilled: true });
    }

    if (isFailed) {
      await prisma.transaction.update({
        where: { id: tx.id },
        data: {
          status:
            eventType === "transaction.cancelled" ? "CANCELLED" : "FAILED",
          rawPayload: rawBody,
        },
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("SasPay webhook error:", err);
    return NextResponse.json(
      { error: "Erreur de traitement du webhook SasPay." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  fulfillPaidTransaction,
  getSasPayCheckoutStatus,
} from "@/lib/saspay";

/**
 * Vérifie côté serveur le statut réel d'une session SasPay
 * via GET /checkout-sessions/{id}/status/ et active l'accès immédiatement si PAID.
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Non connecté." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const reference = String(searchParams.get("ref") || "").trim();
    if (!reference) {
      return NextResponse.json(
        { error: "Référence manquante." },
        { status: 400 }
      );
    }

    const tx = await prisma.transaction.findUnique({
      where: { reference },
      include: {
        vipPlan: { select: { name: true, durationDays: true } },
        coupon: { select: { id: true, title: true } },
      },
    });

    if (!tx || (tx.userId !== user.id && user.role !== "ADMIN")) {
      return NextResponse.json(
        { error: "Transaction introuvable." },
        { status: 404 }
      );
    }

    if (tx.status === "PAID") {
      return NextResponse.json({
        status: "PAID",
        transaction: tx,
      });
    }

    if (tx.externalReference && !tx.externalReference.startsWith("MOCK-")) {
      const remote = await getSasPayCheckoutStatus(tx.externalReference);
      if (remote) {
        if (
          remote.status === "PAID" ||
          remote.transactionStatus === "SUCCESS"
        ) {
          await fulfillPaidTransaction(
            tx.id,
            tx.externalReference,
            JSON.stringify(remote)
          );
          return NextResponse.json({
            status: "PAID",
            transaction: { ...tx, status: "PAID" },
          });
        }

        if (
          remote.status === "CANCELLED" ||
          remote.status === "EXPIRED" ||
          remote.transactionStatus === "FAILED"
        ) {
          const finalStatus =
            remote.status === "CANCELLED" ? "CANCELLED" : "FAILED";
          await prisma.transaction.update({
            where: { id: tx.id },
            data: { status: finalStatus, rawPayload: JSON.stringify(remote) },
          });
          return NextResponse.json({
            status: finalStatus,
            transaction: { ...tx, status: finalStatus },
          });
        }
      }
    }

    return NextResponse.json({
      status: tx.status,
      transaction: tx,
    });
  } catch (err) {
    console.error("GET /api/payments/saspay/verify error:", err);
    return NextResponse.json(
      { error: "Erreur lors de la vérification du paiement." },
      { status: 500 }
    );
  }
}

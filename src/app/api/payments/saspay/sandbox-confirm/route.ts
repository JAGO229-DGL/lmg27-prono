import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { fulfillPaidTransaction, isSasPaySandbox } from "@/lib/saspay";

/**
 * Endpoint dédié au mode SANDBOX SasPay :
 * Permet de simuler la confirmation (ou l'annulation) d'un paiement Mobile Money
 * et déclenche exactement la même logique d'activation que le webhook de production.
 */
export async function POST(request: Request) {
  if (!isSasPaySandbox()) {
    return NextResponse.json(
      { error: "Endpoint désactivé hors mode Sandbox." },
      { status: 403 }
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const body = await request.json();
  const reference = String(body.reference || "").trim();
  const action = String(body.action || "confirm").toLowerCase(); // "confirm" | "cancel"

  const tx = await prisma.transaction.findUnique({ where: { reference } });
  if (!tx || (tx.userId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json(
      { error: "Transaction introuvable." },
      { status: 404 }
    );
  }

  if (action === "cancel") {
    const cancelled = await prisma.transaction.update({
      where: { id: tx.id },
      data: { status: "CANCELLED" },
    });
    return NextResponse.json({ transaction: cancelled });
  }

  const result = await fulfillPaidTransaction(
    tx.id,
    tx.externalReference || `SBX-OK-${tx.reference}`,
    JSON.stringify({ mode: "sandbox", confirmedAt: new Date().toISOString() })
  );

  return NextResponse.json({
    ok: true,
    transaction: result.transaction,
  });
}

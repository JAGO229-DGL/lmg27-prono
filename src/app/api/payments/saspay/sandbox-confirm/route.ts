import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { fulfillPaidTransaction, isLocalMockMode } from "@/lib/saspay";

/**
 * Endpoint uniquement actif lorsqu'aucune clé SASPAY_API_KEY n'est configurée
 * (simulateur de développement local).
 */
export async function POST(request: Request) {
  if (!isLocalMockMode()) {
    return NextResponse.json(
      { error: "Endpoint désactivé lorsque SasPay API est connecté." },
      { status: 403 }
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const body = await request.json();
  const reference = String(body.reference || "").trim();
  const action = String(body.action || "confirm").toLowerCase();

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
    tx.externalReference || `MOCK-OK-${tx.reference}`,
    JSON.stringify({ mode: "local_mock", confirmedAt: new Date().toISOString() })
  );

  return NextResponse.json({
    ok: true,
    transaction: result.transaction,
  });
}

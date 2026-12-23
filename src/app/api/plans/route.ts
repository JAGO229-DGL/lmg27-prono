import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { parseFeatures } from "@/lib/plans";

export async function GET() {
  const plans = await prisma.vipPlan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json({
    plans: plans.map((p) => ({
      ...p,
      features: parseFeatures(p.featuresJson),
    })),
  });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès réservé à l'admin." }, { status: 403 });
  }

  const body = await request.json();
  const id = String(body.id || "");
  if (!id) {
    return NextResponse.json({ error: "Identifiant de formule requis." }, { status: 400 });
  }

  const updateData: Record<string, unknown> = {};
  if (typeof body.priceFcfa === "number" && body.priceFcfa >= 500) {
    updateData.priceFcfa = Math.round(body.priceFcfa);
  }
  if (typeof body.name === "string" && body.name.trim()) {
    updateData.name = body.name.trim();
  }
  if (typeof body.subtitle === "string" && body.subtitle.trim()) {
    updateData.subtitle = body.subtitle.trim();
  }
  if (typeof body.savingsText === "string") {
    updateData.savingsText = body.savingsText.trim() || null;
  }

  const updated = await prisma.vipPlan.update({
    where: { id },
    data: updateData,
  });

  return NextResponse.json({ plan: updated });
}

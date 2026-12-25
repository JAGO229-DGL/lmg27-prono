import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const subject = String(body.subject || "Demande d'assistance").trim();
    const message = String(body.message || "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Veuillez saisir une adresse email valide." },
        { status: 400 }
      );
    }
    if (message.length < 5) {
      return NextResponse.json(
        { error: "Veuillez détailler votre message (5 caractères min.)." },
        { status: 400 }
      );
    }

    const created = await prisma.supportMessage.create({
      data: {
        email,
        subject: subject.slice(0, 140),
        message: message.slice(0, 2000),
      },
    });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    console.error("POST /api/support error:", err);
    return NextResponse.json(
      { error: "Impossible d'envoyer votre message pour le moment." },
      { status: 500 }
    );
  }
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const messages = await prisma.supportMessage.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });

  return NextResponse.json({ messages });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const body = await request.json();
  const id = String(body.id || "");
  const status = body.status === "RESOLVED" ? "RESOLVED" : "OPEN";

  if (!id) {
    return NextResponse.json({ error: "ID manquant." }, { status: 400 });
  }

  const updated = await prisma.supportMessage.update({
    where: { id },
    data: { status },
  });

  return NextResponse.json({ message: updated });
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = String(searchParams.get("id") || "");
  if (!id) {
    return NextResponse.json({ error: "ID manquant." }, { status: 400 });
  }

  await prisma.supportMessage.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

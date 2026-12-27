import { NextResponse } from "next/server";
import { getOrCreateVapidKeys } from "@/lib/web-push";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { publicKey } = await getOrCreateVapidKeys();
    return NextResponse.json({ publicKey });
  } catch (err) {
    console.error("GET /api/push/vapid-key error:", err);
    return NextResponse.json(
      { error: "Impossible d'initialiser les notifications Push." },
      { status: 500 }
    );
  }
}

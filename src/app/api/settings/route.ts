import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès réservé à l'admin." }, { status: 403 });
  }

  const body = await request.json();
  const allowed: Record<string, string> = {
    whatsappUrl: "whatsapp_url",
    telegramUrl: "telegram_url",
    supportWhatsapp: "support_whatsapp",
    announcementBar: "announcement_bar",
    winRateLabel: "win_rate_label",
    communityCount: "community_count",
  };

  for (const [field, dbKey] of Object.entries(allowed)) {
    if (typeof body[field] === "string") {
      await prisma.siteSetting.upsert({
        where: { key: dbKey },
        create: { key: dbKey, value: body[field].trim() },
        update: { value: body[field].trim() },
      });
    }
  }

  const updated = await getSiteSettings();
  return NextResponse.json({ settings: updated });
}

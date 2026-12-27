import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { sendPushToUser } from "@/lib/web-push";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Connectez-vous pour activer les alertes Push." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const endpoint = String(body?.endpoint || "").trim();
    const p256dh = String(body?.keys?.p256dh || "").trim();
    const auth = String(body?.keys?.auth || "").trim();
    const sendWelcome = body?.sendWelcome !== false;

    if (!endpoint || !p256dh || !auth) {
      return NextResponse.json(
        { error: "Souscription Push invalide." },
        { status: 400 }
      );
    }

    const userAgent = request.headers.get("user-agent")?.slice(0, 240) || null;

    await prisma.pushSubscription.upsert({
      where: { endpoint },
      update: {
        userId: user.id,
        p256dh,
        auth,
        userAgent,
      },
      create: {
        userId: user.id,
        endpoint,
        p256dh,
        auth,
        userAgent,
      },
    });

    if (sendWelcome) {
      // Notification de confirmation immédiate sur l'appareil
      sendPushToUser(user.id, {
        title: "📲 Alertes VIP LMG 27 activées !",
        body: "Vous recevrez désormais les nouveaux coupons VIP et messages directement sur votre téléphone.",
        url: "/coupons?tab=vip",
        tag: "lmg27-push-welcome",
      }).catch(() => {});
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/push/subscribe error:", err);
    return NextResponse.json(
      { error: "Erreur lors de l'activation des alertes Push." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: true });
    }

    const body = await request.json().catch(() => ({}));
    const endpoint = String(body?.endpoint || "").trim();

    if (endpoint) {
      await prisma.pushSubscription.deleteMany({
        where: { userId: user.id, endpoint },
      });
    } else {
      await prisma.pushSubscription.deleteMany({
        where: { userId: user.id },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/push/subscribe error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

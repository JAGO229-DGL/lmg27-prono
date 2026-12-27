import * as webpush from "web-push";
import { prisma } from "@/lib/prisma";

const VAPID_PUB_KEY_SETTING = "vapid_public_key";
const VAPID_PRIV_KEY_SETTING = "vapid_private_key";
const VAPID_SUBJECT = "mailto:contact@lmg27prono.com";

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

/**
 * Récupère les clés VAPID (depuis process.env si définies, sinon générées une seule fois
 * et stockées de façon permanente dans SiteSetting sur le disque SQLite persistant).
 */
export async function getOrCreateVapidKeys(): Promise<{
  publicKey: string;
  privateKey: string;
}> {
  const envPub = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPriv = process.env.VAPID_PRIVATE_KEY?.trim();
  if (envPub && envPriv) {
    return { publicKey: envPub, privateKey: envPriv };
  }

  const rows = await prisma.siteSetting.findMany({
    where: {
      key: { in: [VAPID_PUB_KEY_SETTING, VAPID_PRIV_KEY_SETTING] },
    },
  });

  const existingPub = rows.find((r) => r.key === VAPID_PUB_KEY_SETTING)?.value;
  const existingPriv = rows.find((r) => r.key === VAPID_PRIV_KEY_SETTING)?.value;

  if (existingPub && existingPriv) {
    return { publicKey: existingPub, privateKey: existingPriv };
  }

  const generated = webpush.generateVAPIDKeys();

  await prisma.$transaction([
    prisma.siteSetting.upsert({
      where: { key: VAPID_PUB_KEY_SETTING },
      update: { value: generated.publicKey },
      create: { key: VAPID_PUB_KEY_SETTING, value: generated.publicKey },
    }),
    prisma.siteSetting.upsert({
      where: { key: VAPID_PRIV_KEY_SETTING },
      update: { value: generated.privateKey },
      create: { key: VAPID_PRIV_KEY_SETTING, value: generated.privateKey },
    }),
  ]);

  return generated;
}

async function sendToSubscriptions(
  subscriptions: { id: string; endpoint: string; p256dh: string; auth: string }[],
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  if (subscriptions.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const { publicKey, privateKey } = await getOrCreateVapidKeys();
  webpush.setVapidDetails(VAPID_SUBJECT, publicKey, privateKey);

  const jsonPayload = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/chat-vip",
    tag: payload.tag || "lmg27-vip",
  });

  let sent = 0;
  let failed = 0;
  const deadIds: string[] = [];

  await Promise.allSettled(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          jsonPayload,
          { TTL: 60 * 60 * 12 } // 12 heures
        );
        sent++;
      } catch (err: unknown) {
        failed++;
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          deadIds.push(sub.id);
        }
      }
    })
  );

  if (deadIds.length > 0) {
    await prisma.pushSubscription
      .deleteMany({ where: { id: { in: deadIds } } })
      .catch(() => {});
  }

  return { sent, failed };
}

/**
 * Envoie une notification Push à un utilisateur précis (ex: confirmation d'activation).
 */
export async function sendPushToUser(userId: string, payload: PushPayload) {
  const subs = await prisma.pushSubscription.findMany({
    where: { userId },
    select: { id: true, endpoint: true, p256dh: true, auth: true },
  });
  return sendToSubscriptions(subs, payload);
}

/**
 * Envoie une notification Push à TOUS les abonnés VIP actifs ayant activé les alertes.
 */
export async function sendPushToActiveVips(payload: PushPayload): Promise<{
  sent: number;
  failed: number;
  activeVipCount: number;
  subscribedDeviceCount: number;
}> {
  const now = new Date();
  const activeVips = await prisma.user.findMany({
    where: {
      role: { not: "ADMIN" },
      vipExpiresAt: { gt: now },
    },
    select: { id: true },
  });

  const vipIds = activeVips.map((u) => u.id);
  if (vipIds.length === 0) {
    return {
      sent: 0,
      failed: 0,
      activeVipCount: 0,
      subscribedDeviceCount: 0,
    };
  }

  const subs = await prisma.pushSubscription.findMany({
    where: { userId: { in: vipIds } },
    select: { id: true, endpoint: true, p256dh: true, auth: true },
  });

  const { sent, failed } = await sendToSubscriptions(subs, payload);

  return {
    sent,
    failed,
    activeVipCount: vipIds.length,
    subscribedDeviceCount: subs.length,
  };
}

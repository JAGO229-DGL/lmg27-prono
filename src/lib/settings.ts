import { prisma } from "./prisma";

export interface PublicSiteSettings {
  whatsappUrl: string;
  telegramUrl: string;
  supportWhatsapp: string;
  announcementBar: string;
  winRateLabel: string;
  communityCount: string;
}

export const DEFAULT_SETTINGS: Record<string, string> = {
  whatsapp_url: "https://whatsapp.com/channel/lmg27prono",
  telegram_url: "https://t.me/lmg27prono",
  support_whatsapp: "https://wa.me/2250700000000",
  announcement_bar:
    "Nouveaux coupons du jour en ligne — Déblocage instantané par Mobile Money (SasPay)",
  winRateLabel: "84%",
  win_rate_label: "84%",
  community_count: "12 500+",
};

export async function getSiteSettings(): Promise<PublicSiteSettings> {
  const rows = await prisma.siteSetting.findMany();
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    whatsappUrl: map.get("whatsapp_url") || DEFAULT_SETTINGS.whatsapp_url,
    telegramUrl: map.get("telegram_url") || DEFAULT_SETTINGS.telegram_url,
    supportWhatsapp:
      map.get("support_whatsapp") || DEFAULT_SETTINGS.support_whatsapp,
    announcementBar:
      map.get("announcement_bar") || DEFAULT_SETTINGS.announcement_bar,
    winRateLabel: map.get("win_rate_label") || DEFAULT_SETTINGS.win_rate_label,
    communityCount:
      map.get("community_count") || DEFAULT_SETTINGS.community_count,
  };
}

"use client";

import Link from "next/link";

export interface TickerItem {
  id: string;
  label: string;
  accessType: string;
  odds: string;
  href: string;
}

export function LiveTicker({ items }: { items: TickerItem[] }) {
  const displayItems: TickerItem[] =
    items.length > 0
      ? items
      : [
          {
            id: "default-1",
            label: "Suivez les scores football en temps réel",
            accessType: "LIVE",
            odds: "",
            href: "/direct",
          },
          {
            id: "default-2",
            label: "Matchs Uniques 1 000 FCFA & Pass VIP Tout Inclus",
            accessType: "VIP",
            odds: "",
            href: "/vip",
          },
          {
            id: "default-3",
            label: "Pronostics gratuits & grosses cotes LMG 27",
            accessType: "FREE",
            odds: "",
            href: "/coupons",
          },
        ];

  const loop = [...displayItems, ...displayItems];

  return (
    <div className="bg-stadium-950 border-b border-albiceleste-400/15 text-xs overflow-hidden">
      <div className="mx-auto max-w-7xl flex items-center">
        <Link
          href="/direct"
          className="shrink-0 inline-flex items-center gap-1.5 bg-rose-500/20 border-r border-rose-400/30 px-3 sm:px-4 py-2 font-extrabold uppercase tracking-wider text-rose-300 hover:bg-rose-500/30 transition z-10"
        >
          <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
          <span>En direct</span>
        </Link>

        <div className="relative flex-1 overflow-hidden py-2">
          <div className="ticker-track flex items-center gap-8 whitespace-nowrap px-4">
            {loop.map((item, idx) => (
              <Link
                key={`${item.id}-${idx}`}
                href={item.href}
                className="inline-flex items-center gap-2 text-slate-300 hover:text-white transition"
              >
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                    item.accessType === "VIP"
                      ? "bg-vip-400/20 text-vip-300"
                      : item.accessType === "SINGLE"
                        ? "bg-albiceleste-500/20 text-albiceleste-300"
                        : item.accessType === "LIVE"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {item.accessType === "VIP"
                    ? "VIP"
                    : item.accessType === "SINGLE"
                      ? "Match Unique"
                      : item.accessType === "LIVE"
                        ? "Live"
                        : "Gratuit"}
                </span>
                <span className="font-semibold text-slate-200">
                  {item.label}
                </span>
                {item.odds && (
                  <span className="font-display text-sm font-extrabold text-vip-300">
                    Cote {item.odds}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

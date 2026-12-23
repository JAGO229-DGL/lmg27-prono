import Link from "next/link";
import { Radio, Crown } from "lucide-react";
import { LiveMatchesClient } from "@/components/LiveMatchesClient";

export const dynamic = "force-dynamic";

export default function DirectPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="stadium-card albiceleste-stripes rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-rose-300">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" />
            Scores Football en Temps Réel
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-white flex items-center gap-3">
            <Radio className="h-8 w-8 text-rose-400" />
            Matchs En Direct
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Suivez tous les matchs de football en direct actuellement : scores,
            minutes de jeu et résultats du jour actualisés en temps réel.
          </p>
        </div>

        <Link
          href="/vip"
          className="shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-vip-300 to-vip-500 px-5 py-3.5 text-sm font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 transition"
        >
          <Crown className="h-4 w-4" />
          Accéder au VIP
        </Link>
      </div>

      <LiveMatchesClient />
    </div>
  );
}

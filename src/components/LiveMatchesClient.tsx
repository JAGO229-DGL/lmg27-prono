"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { RefreshCw, Search, Radio, Clock, CheckCircle2, Trophy } from "lucide-react";
import type { LiveMatchItem } from "@/app/api/live/route";

type FilterState = "live" | "all" | "upcoming" | "finished";

interface LivePayload {
  updatedAt: string;
  counts: {
    total: number;
    live: number;
    upcoming: number;
    finished: number;
  };
  matches: LiveMatchItem[];
  error?: string;
}

function formatHour(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "--:--";
  }
}

export function LiveMatchesClient() {
  const [data, setData] = useState<LivePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterState>("live");
  const [query, setQuery] = useState("");
  const [autoSwitched, setAutoSwitched] = useState(false);

  const fetchLive = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch("/api/live", { cache: "no-store" });
      if (!res.ok) return;
      const json: LivePayload = await res.json();
      if (!json || !Array.isArray(json.matches)) return;
      const safeCounts = json.counts || {
        total: json.matches.length,
        live: 0,
        upcoming: 0,
        finished: 0,
      };
      setData({ ...json, counts: safeCounts });
      // Si aucun match n'est en cours à cette minute, basculer sur "Tous du jour" au 1er chargement
      if (!autoSwitched && safeCounts.live === 0 && safeCounts.total > 0) {
        setFilter("all");
        setAutoSwitched(true);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [autoSwitched]);

  useEffect(() => {
    fetchLive(false);
    const interval = setInterval(() => fetchLive(false), 45_000);
    return () => clearInterval(interval);
  }, [fetchLive]);

  const groupedByLeague = useMemo(() => {
    const list = data?.matches || [];
    const q = query.trim().toLowerCase();

    const filtered = list.filter((m) => {
      if (filter !== "all" && m.state !== filter) return false;
      if (q) {
        return (
          m.homeName.toLowerCase().includes(q) ||
          m.awayName.toLowerCase().includes(q) ||
          m.leagueName.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const map = new Map<string, LiveMatchItem[]>();
    for (const m of filtered) {
      const arr = map.get(m.leagueName) || [];
      arr.push(m);
      map.set(m.leagueName, arr);
    }
    return Array.from(map.entries());
  }, [data, filter, query]);

  const counts = data?.counts || { total: 0, live: 0, upcoming: 0, finished: 0 };

  return (
    <div className="space-y-6">
      {/* Barre filtres + recherche + refresh */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            {
              key: "live" as FilterState,
              label: "En direct",
              count: counts.live,
              icon: Radio,
            },
            {
              key: "all" as FilterState,
              label: "Tous du jour",
              count: counts.total,
              icon: Trophy,
            },
            {
              key: "upcoming" as FilterState,
              label: "À venir",
              count: counts.upcoming,
              icon: Clock,
            },
            {
              key: "finished" as FilterState,
              label: "Terminés",
              count: counts.finished,
              icon: CheckCircle2,
            },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? tab.key === "live"
                      ? "bg-rose-500 text-white shadow-lg"
                      : "bg-albiceleste-400 text-stadium-950 shadow-glow"
                    : "border border-white/10 bg-stadium-850 text-slate-300 hover:text-white"
                }`}
              >
                <tab.icon
                  className={`h-4 w-4 ${
                    tab.key === "live" && !active ? "text-rose-400" : ""
                  }`}
                />
                {tab.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                    active ? "bg-black/20" : "bg-white/10"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher équipe ou ligue..."
              className="w-full rounded-xl border border-white/15 bg-stadium-950 pl-10 pr-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-albiceleste-400 focus:outline-none"
            />
          </div>
          <button
            onClick={() => fetchLive(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-albiceleste-400/35 bg-albiceleste-500/15 px-3.5 py-2.5 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-500/25 transition shrink-0"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Actualiser
          </button>
        </div>
      </div>

      {data?.updatedAt && (
        <p className="text-xs text-slate-400">
          Dernière mise à jour : {formatHour(data.updatedAt)} · Actualisation automatique toutes les 45 secondes
        </p>
      )}

      {data?.error && (
        <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {data.error}
        </div>
      )}

      {/* Liste des matchs groupés par compétition */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="stadium-card rounded-3xl p-6 animate-pulse h-36"
            />
          ))}
        </div>
      ) : groupedByLeague.length === 0 ? (
        <div className="stadium-card rounded-3xl p-10 text-center space-y-3">
          <Radio className="mx-auto h-9 w-9 text-slate-500" />
          <p className="font-display text-2xl font-extrabold uppercase text-white">
            {filter === "live"
              ? "Aucun match en direct à cette minute"
              : "Aucun match trouvé"}
          </p>
          <p className="text-sm text-slate-400">
            {filter === "live"
              ? "Consultez les autres matchs du jour (à venir ou terminés)."
              : "Essayez un autre filtre ou une autre recherche."}
          </p>
          {filter === "live" && counts.total > 0 && (
            <button
              onClick={() => setFilter("all")}
              className="inline-flex items-center gap-2 rounded-xl bg-albiceleste-400 px-5 py-2.5 text-sm font-extrabold text-stadium-950 hover:bg-albiceleste-300 transition"
            >
              Voir tous les matchs du jour ({counts.total})
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByLeague.map(([leagueName, leagueMatches]) => (
            <section
              key={leagueName}
              className="stadium-card rounded-3xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-white/10 bg-stadium-950/75 px-5 py-3.5">
                <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-albiceleste-300">
                  {leagueName}
                </h2>
                <span className="text-xs font-bold text-slate-400">
                  {leagueMatches.length} match{leagueMatches.length > 1 ? "s" : ""}
                </span>
              </div>

              <div className="divide-y divide-white/5">
                {leagueMatches.map((m) => {
                  const isLive = m.state === "live";
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 hover:bg-white/[0.02] transition"
                    >
                      {/* Statut / Minute */}
                      <div className="w-20 sm:w-24 shrink-0">
                        {isLive ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 border border-rose-400/45 px-2.5 py-1 text-[11px] font-extrabold text-rose-300">
                            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                            {m.clock || m.statusText}
                          </span>
                        ) : m.state === "upcoming" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-albiceleste-500/15 border border-albiceleste-400/30 px-2.5 py-1 text-[11px] font-bold text-albiceleste-300">
                            {formatHour(m.kickoffAt)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-[11px] font-bold text-slate-400">
                            {m.statusText}
                          </span>
                        )}
                      </div>

                      {/* Équipes & Scores */}
                      <div className="flex-1 min-w-0 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
                        {/* Domicile */}
                        <div className="flex items-center justify-end gap-2 min-w-0">
                          <span className="text-xs sm:text-sm font-bold text-white truncate text-right">
                            {m.homeName}
                          </span>
                          {m.homeLogo ? (
                            <img
                              src={m.homeLogo}
                              alt={m.homeName}
                              className="h-6 w-6 sm:h-7 sm:w-7 object-contain shrink-0"
                            />
                          ) : (
                            <span className="h-6 w-6 rounded-full bg-white/10 shrink-0" />
                          )}
                        </div>

                        {/* Score central */}
                        <div
                          className={`rounded-xl px-3 py-1.5 font-display text-xl sm:text-2xl font-extrabold tracking-wider text-center min-w-[68px] ${
                            isLive
                              ? "bg-rose-500/20 border border-rose-400/40 text-white"
                              : "bg-stadium-950 border border-white/10 text-albiceleste-300"
                          }`}
                        >
                          {m.homeScore} - {m.awayScore}
                        </div>

                        {/* Extérieur */}
                        <div className="flex items-center justify-start gap-2 min-w-0">
                          {m.awayLogo ? (
                            <img
                              src={m.awayLogo}
                              alt={m.awayName}
                              className="h-6 w-6 sm:h-7 sm:w-7 object-contain shrink-0"
                            />
                          ) : (
                            <span className="h-6 w-6 rounded-full bg-white/10 shrink-0" />
                          )}
                          <span className="text-xs sm:text-sm font-bold text-white truncate">
                            {m.awayName}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

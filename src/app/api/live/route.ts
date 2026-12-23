import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export interface LiveMatchItem {
  id: string;
  leagueSlug: string;
  leagueName: string;
  homeName: string;
  homeLogo: string | null;
  homeScore: string;
  awayName: string;
  awayLogo: string | null;
  awayScore: string;
  state: "live" | "upcoming" | "finished";
  statusText: string;
  clock: string;
  kickoffAt: string;
}

interface EspnCompetitor {
  homeAway?: string;
  score?: string;
  team?: {
    displayName?: string;
    shortDisplayName?: string;
    logo?: string;
  };
}

interface EspnEvent {
  id?: string;
  date?: string;
  competitions?: {
    competitors?: EspnCompetitor[];
  }[];
  status?: {
    displayClock?: string;
    type?: {
      state?: string;
      shortDetail?: string;
      description?: string;
    };
  };
}

interface EspnScoreGroup {
  leagues?: {
    slug?: string;
    name?: string;
  }[];
  events?: EspnEvent[];
}

function mapState(espnState?: string): "live" | "upcoming" | "finished" {
  if (espnState === "in") return "live";
  if (espnState === "post") return "finished";
  return "upcoming";
}

function translateDetail(detail?: string, state?: string): string {
  if (!detail) {
    if (state === "live") return "En cours";
    if (state === "finished") return "Terminé";
    return "À venir";
  }
  const d = detail.trim();
  if (d === "FT") return "Terminé";
  if (d === "HT") return "Mi-temps";
  if (d === "AET") return "Fin (a.p.)";
  if (d === "FT-Pens" || d === "PEN") return "Tirs au but";
  if (d === "Postponed") return "Reporté";
  if (d === "Canceled") return "Annulé";
  return d;
}

// Cache mémoire court (30s) pour éviter d'appeler l'API externe à chaque rafraîchissement
let cache: { timestamp: number; payload: unknown } | null = null;
const CACHE_TTL_MS = 30_000;

export async function GET() {
  try {
    if (cache && Date.now() - cache.timestamp < CACHE_TTL_MS) {
      return NextResponse.json(cache.payload);
    }

    const res = await fetch(
      "https://site.api.espn.com/apis/site/v2/sports/soccer/scorepanel",
      {
        headers: {
          "User-Agent": "LMG27Prono/1.0",
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      throw new Error(`API Football HTTP ${res.status}`);
    }

    const data = (await res.json()) as { scores?: EspnScoreGroup[] };
    const groups = data.scores || [];
    const matches: LiveMatchItem[] = [];
    const seen = new Set<string>();

    for (const group of groups) {
      const leagueName = group.leagues?.[0]?.name || "Football";
      const leagueSlug = group.leagues?.[0]?.slug || "football";

      for (const ev of group.events || []) {
        if (!ev.id || seen.has(ev.id)) continue;
        seen.add(ev.id);

        const comp = ev.competitions?.[0];
        const home = comp?.competitors?.find((c) => c.homeAway === "home");
        const away = comp?.competitors?.find((c) => c.homeAway === "away");
        if (!home || !away) continue;

        const state = mapState(ev.status?.type?.state);
        const rawDetail = ev.status?.type?.shortDetail;

        matches.push({
          id: ev.id,
          leagueSlug,
          leagueName,
          homeName: home.team?.displayName || home.team?.shortDisplayName || "Domicile",
          homeLogo: home.team?.logo || null,
          homeScore: state === "upcoming" ? "-" : String(home.score ?? "0"),
          awayName: away.team?.displayName || away.team?.shortDisplayName || "Extérieur",
          awayLogo: away.team?.logo || null,
          awayScore: state === "upcoming" ? "-" : String(away.score ?? "0"),
          state,
          statusText: translateDetail(rawDetail, state),
          clock: ev.status?.displayClock || "",
          kickoffAt: ev.date || new Date().toISOString(),
        });
      }
    }

    // Trier : En direct d'abord, puis À venir, puis Terminés
    const order = { live: 0, upcoming: 1, finished: 2 };
    matches.sort((a, b) => {
      if (order[a.state] !== order[b.state]) {
        return order[a.state] - order[b.state];
      }
      return new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime();
    });

    const payload = {
      updatedAt: new Date().toISOString(),
      counts: {
        total: matches.length,
        live: matches.filter((m) => m.state === "live").length,
        upcoming: matches.filter((m) => m.state === "upcoming").length,
        finished: matches.filter((m) => m.state === "finished").length,
      },
      matches,
    };

    cache = { timestamp: Date.now(), payload };
    return NextResponse.json(payload);
  } catch (err) {
    console.error("GET /api/live error:", err);
    return NextResponse.json(
      {
        updatedAt: new Date().toISOString(),
        counts: { total: 0, live: 0, upcoming: 0, finished: 0 },
        matches: [],
        error: "Flux live momentanément indisponible. Réessayez dans un instant.",
      },
      { status: 200 }
    );
  }
}

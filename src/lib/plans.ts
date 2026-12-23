export function formatFcfa(amount: number): string {
  return `${amount.toLocaleString("fr-FR")} FCFA`;
}

export function formatDateFr(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatShortDateFr(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function parseFeatures(featuresJson: string): string[] {
  try {
    const parsed = JSON.parse(featuresJson);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export const COUPON_STATUS_META: Record<
  string,
  { label: string; className: string }
> = {
  PENDING: {
    label: "En cours",
    className: "bg-albiceleste-500/15 text-albiceleste-300 border-albiceleste-400/30",
  },
  WON: {
    label: "Validé ✓",
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-400/35",
  },
  LOST: {
    label: "Perdu",
    className: "bg-rose-500/15 text-rose-300 border-rose-400/35",
  },
};

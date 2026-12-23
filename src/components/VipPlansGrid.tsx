import Link from "next/link";
import { CheckCircle2, Crown, Sparkles, ArrowRight, Zap } from "lucide-react";
import { formatFcfa, parseFeatures } from "@/lib/plans";

export interface VipPlanItem {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  badge: string | null;
  durationDays: number;
  priceFcfa: number;
  savingsText: string | null;
  featuresJson: string;
}

export function VipPlansGrid({ plans }: { plans: VipPlanItem[] }) {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {plans.map((plan) => {
        const features = parseFeatures(plan.featuresJson);
        const isBest = plan.slug === "vip-1m" || plan.durationDays >= 30;
        const isPopular = plan.slug === "vip-2w" || plan.durationDays === 14;

        return (
          <div
            key={plan.id}
            className={`relative flex flex-col rounded-3xl p-6 sm:p-7 transition-all duration-200 hover:-translate-y-1 ${
              isBest
                ? "stadium-card-vip shadow-glow-vip ring-1 ring-vip-400/50"
                : isPopular
                  ? "stadium-card ring-1 ring-albiceleste-400/50 shadow-glow"
                  : "stadium-card"
            }`}
          >
            {plan.badge && (
              <div
                className={`absolute -top-3.5 right-6 inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider shadow-lg ${
                  isBest
                    ? "bg-gradient-to-r from-vip-300 to-vip-500 text-stadium-950"
                    : isPopular
                      ? "bg-gradient-to-r from-albiceleste-300 to-albiceleste-500 text-stadium-950"
                      : "bg-stadium-800 border border-albiceleste-400/40 text-albiceleste-300"
                }`}
              >
                {isBest ? (
                  <Crown className="h-3.5 w-3.5" />
                ) : isPopular ? (
                  <Sparkles className="h-3.5 w-3.5" />
                ) : (
                  <Zap className="h-3.5 w-3.5" />
                )}
                {plan.badge}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-albiceleste-300">
                Accès {plan.durationDays} jours
              </p>
              <h3 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">
                {plan.name}
              </h3>
              <p className="text-sm text-slate-400">{plan.subtitle}</p>
            </div>

            <div className="mt-6 pb-6 border-b border-white/10">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-5xl font-extrabold text-white">
                  {plan.priceFcfa.toLocaleString("fr-FR")}
                </span>
                <span className="font-display text-xl font-bold text-albiceleste-300">
                  FCFA
                </span>
                <span className="text-xs text-slate-400 ml-1">
                  / {plan.durationDays} j
                </span>
              </div>
              {plan.savingsText && (
                <p
                  className={`mt-2 inline-block rounded-lg px-2.5 py-1 text-xs font-bold ${
                    isBest
                      ? "bg-vip-400/15 text-vip-300 border border-vip-400/30"
                      : "bg-albiceleste-500/15 text-albiceleste-300 border border-albiceleste-400/25"
                  }`}
                >
                  {plan.savingsText}
                </p>
              )}
            </div>

            <ul className="mt-6 space-y-3 flex-1">
              {features.map((feat, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-slate-200"
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      isBest ? "text-vip-400" : "text-albiceleste-400"
                    }`}
                  />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <Link
              href={`/checkout?type=VIP&plan=${plan.slug}`}
              className={`mt-8 w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold transition ${
                isBest
                  ? "bg-gradient-to-r from-vip-300 via-vip-400 to-vip-500 text-stadium-950 shadow-glow-vip hover:brightness-105"
                  : isPopular
                    ? "bg-gradient-to-r from-albiceleste-400 to-albiceleste-600 text-white shadow-glow hover:from-albiceleste-300 hover:to-albiceleste-500"
                    : "border border-albiceleste-400/40 bg-albiceleste-500/15 text-white hover:bg-albiceleste-500/25"
              }`}
            >
              Activer {plan.name} · {formatFcfa(plan.priceFcfa)}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        );
      })}
    </div>
  );
}

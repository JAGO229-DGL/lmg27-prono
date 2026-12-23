import Link from "next/link";
import { Crown, ShieldCheck, Ticket, HelpCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { VipPlansGrid } from "@/components/VipPlansGrid";

export const dynamic = "force-dynamic";

export default async function VipPage() {
  const plans = await prisma.vipPlan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const faqs = [
    {
      q: "Comment fonctionne le déblocage après paiement SasPay ?",
      a: "Dès que votre paiement via SasPay est confirmé, votre compte passe automatiquement en statut VIP et tous les tickets VIP ainsi que tous les matchs uniques deviennent immédiatement accessibles.",
    },
    {
      q: "Quelle est la différence entre VIP et Match Unique (1 000 FCFA) ?",
      a: "Le Match Unique permet d'acheter un seul pronostic précis à 1 000 FCFA sans abonnement. L'abonnement VIP (1 semaine, 2 semaines ou 1 mois) débloque en illimité tous les tickets VIP et tous les matchs uniques pendant toute la durée du pass.",
    },
    {
      q: "Mon abonnement se renouvelle-t-il automatiquement ?",
      a: "Non ! Aucun débit automatique. À la fin de votre période (7, 14 ou 30 jours), vous décidez librement de prolonger via SasPay.",
    },
  ];

  return (
    <div className="space-y-16 py-10">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-vip-400/40 bg-vip-400/15 px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-vip-300">
            <Crown className="h-3.5 w-3.5" />
            Abonnements Officiels LMG 27
          </span>
          <h1 className="font-display text-5xl sm:text-6xl font-extrabold uppercase text-white">
            Passez au niveau <span className="text-vip-400">VIP</span>
          </h1>
          <p className="text-base text-slate-300">
            1 semaine · 2 semaines · 1 mois — Paiement instantané propulsé par{" "}
            <strong className="text-white">SasPay</strong>.
          </p>
        </div>

        <VipPlansGrid plans={plans} />

        {/* Rappel Matchs Uniques */}
        <div className="stadium-card rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-albiceleste-500/20 border border-albiceleste-400/40 text-albiceleste-300">
              <Ticket className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-white">
                Vous préférez tester à l&apos;unité ?
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Débloquez nos{" "}
                <strong className="text-albiceleste-300">
                  Matchs Uniques à 1 000 FCFA
                </strong>{" "}
                directement sur la page des matchs du jour, sans engagement.
              </p>
            </div>
          </div>
          <Link
            href="/coupons?tab=single"
            className="shrink-0 rounded-2xl border border-albiceleste-400/40 bg-albiceleste-500/15 px-5 py-3 text-sm font-bold text-albiceleste-200 hover:bg-albiceleste-500/25 transition"
          >
            Voir les Matchs Uniques
          </Link>
        </div>

        {/* FAQ */}
        <div className="space-y-5">
          <div className="flex items-center gap-2 text-albiceleste-300">
            <HelpCircle className="h-5 w-5" />
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              Questions fréquentes
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {faqs.map((item, i) => (
              <div
                key={i}
                className="stadium-card rounded-2xl p-5 space-y-2"
              >
                <h3 className="font-bold text-white text-sm">{item.q}</h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>

        <p className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          Paiement instantané propulsé par SasPay.
        </p>
      </section>
    </div>
  );
}

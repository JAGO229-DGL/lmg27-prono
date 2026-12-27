import Link from "next/link";
import {
  Crown,
  Ticket,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Flame,
  BarChart3,
  Radio,
  Gem,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isVipActive } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { activeCouponWhere } from "@/lib/coupons";
import { VipPlansGrid } from "@/components/VipPlansGrid";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, settings, plans, counts] = await Promise.all([
    getCurrentUser(),
    getSiteSettings(),
    prisma.vipPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    Promise.all([
      prisma.coupon.count({ where: activeCouponWhere({ accessType: "FREE" }) }),
      prisma.coupon.count({
        where: activeCouponWhere({
          accessType: "SINGLE",
          priceFcfa: { lt: 2000 },
        }),
      }),
      prisma.coupon.count({
        where: activeCouponWhere({
          accessType: "SINGLE",
          priceFcfa: { gte: 2000 },
        }),
      }),
      prisma.coupon.count({ where: activeCouponWhere({ accessType: "VIP" }) }),
    ]),
  ]);

  const userIsVip = isVipActive(user?.vipExpiresAt) || user?.role === "ADMIN";
  const [freeCount, single1000Count, single2000Count, vipCount] = counts;

  return (
    <div className="space-y-16 pb-12">
      {/* HERO LMG 27 PRONO */}
      <section className="relative overflow-hidden border-b border-albiceleste-400/15 albiceleste-stripes">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Colonne Gauche : Message & CTA */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-albiceleste-400/35 bg-albiceleste-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-albiceleste-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                LMG 27 Prono · Simple, Rapide &amp; Sécurisé
              </div>

              <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-extrabold uppercase leading-[0.96] tracking-tight text-white">
                Vos pronostics officiels{" "}
                <span className="text-albiceleste-400">LMG 27</span> prêts à
                jouer
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-slate-300 leading-relaxed">
                Consultez nos{" "}
                <strong className="text-white">pronostics gratuits</strong>,
                débloquez un{" "}
                <strong className="text-albiceleste-300">
                  match unique (1 000 ou 2 000 FCFA)
                </strong>
                , ou accédez à tout en illimité avec un{" "}
                <strong className="text-vip-300">abonnement VIP</strong>.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/coupons?tab=free"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-albiceleste-400 to-albiceleste-600 px-6 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-glow hover:from-albiceleste-300 hover:to-albiceleste-500 transition"
                >
                  <Ticket className="h-5 w-5" />
                  Voir les Matchs du Jour
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href="#tarifs-vip"
                  className="inline-flex items-center gap-2 rounded-2xl border border-vip-400/45 bg-vip-400/15 px-6 py-3.5 text-sm sm:text-base font-extrabold text-vip-300 hover:bg-vip-400/25 transition"
                >
                  <Crown className="h-5 w-5" />
                  Devenir VIP
                </a>

                <Link
                  href="/direct"
                  className="inline-flex items-center gap-2 rounded-2xl border border-rose-400/45 bg-rose-500/15 px-5 py-3.5 text-sm sm:text-base font-extrabold text-rose-200 hover:bg-rose-500/25 transition"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" />
                  <Radio className="h-4 w-4" />
                  En direct
                </Link>
              </div>

              {/* Compteurs */}
              <div className="grid grid-cols-3 gap-3 pt-3 max-w-lg">
                <div className="rounded-2xl border border-white/10 bg-stadium-900/75 p-3.5">
                  <p className="font-display text-3xl font-extrabold text-albiceleste-300">
                    {settings.winRateLabel}
                  </p>
                  <p className="text-[11px] font-medium text-slate-400">
                    Taux de réussite
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-stadium-900/75 p-3.5">
                  <p className="font-display text-3xl font-extrabold text-white">
                    {settings.communityCount}
                  </p>
                  <p className="text-[11px] font-medium text-slate-400">
                    Membres actifs
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-stadium-900/75 p-3.5">
                  <p className="font-display text-3xl font-extrabold text-vip-300">
                    1 000 F
                  </p>
                  <p className="text-[11px] font-medium text-slate-400">
                    Match unique
                  </p>
                </div>
              </div>
            </div>

            {/* Colonne Droite : Visuel Maillot LMG 27 */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-md">
                <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-albiceleste-600/35 via-albiceleste-400/20 to-vip-400/20 blur-2xl" />
                <div className="relative overflow-hidden rounded-[2rem] border-2 border-albiceleste-400/40 bg-stadium-900 shadow-2xl">
                  <div className="relative aspect-[4/5] w-full overflow-hidden">
                    <img
                      src="/images/lmg27-jersey.jpg"
                      alt="Maillot officiel LMG 27 Prono"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-stadium-950/60 via-transparent to-transparent" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SÉLECTION DU JOUR — 3 PILIERS CLIQUABLES (organisation façon maitredufoot.com) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-wide text-white">
              Sélection du jour
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Choisissez directement votre espace : pronostics gratuits, matchs uniques ou accès VIP tout inclus.
            </p>
          </div>
          <Link
            href="/resultats"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-albiceleste-300 hover:text-white transition"
          >
            <BarChart3 className="h-4 w-4" />
            Voir nos résultats
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Pilier 1 : Gratuits */}
          <Link
            href="/coupons?tab=free"
            className="stadium-card group rounded-3xl p-6 flex flex-col justify-between gap-5 hover:-translate-y-1 hover:border-emerald-400/45 transition-all"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
                  <Sparkles className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-bold text-emerald-300">
                  {freeCount} actif{freeCount > 1 ? "s" : ""}
                </span>
              </div>
              <h3 className="font-display text-3xl font-extrabold uppercase text-white">
                Gratuits
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Accès libre chaque jour pour découvrir nos tickets.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-300 group-hover:translate-x-1 transition-transform">
              Voir les gratuits <ArrowRight className="h-4 w-4" />
            </div>
          </Link>

          {/* Pilier 2 : Matchs Uniques 1 000 FCFA */}
          <Link
            href="/coupons?tab=single1000"
            className="stadium-card group rounded-3xl p-6 flex flex-col justify-between gap-5 hover:-translate-y-1 hover:border-albiceleste-400/55 hover:shadow-glow transition-all"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-albiceleste-500/15 border border-albiceleste-400/35 text-albiceleste-300">
                  <Flame className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-albiceleste-500/15 border border-albiceleste-400/35 px-3 py-1 text-xs font-bold text-albiceleste-300">
                  {single1000Count} dispo{single1000Count > 1 ? "s" : ""}
                </span>
              </div>
              <h3 className="font-display text-3xl font-extrabold uppercase text-white">
                Matchs · 1 000 F
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Tickets ciblés à l&apos;unité à 1 000 FCFA, sans abonnement.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-albiceleste-300 group-hover:translate-x-1 transition-transform">
              Voir les 1 000 F <ArrowRight className="h-4 w-4" />
            </div>
          </Link>

          {/* Pilier 3 : Grosses Cotes 2 000 FCFA */}
          <Link
            href="/coupons?tab=single2000"
            className="stadium-card group rounded-3xl p-6 flex flex-col justify-between gap-5 hover:-translate-y-1 hover:border-orange-400/55 transition-all"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 border border-orange-400/35 text-orange-300">
                  <Gem className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-orange-500/15 border border-orange-400/35 px-3 py-1 text-xs font-bold text-orange-300">
                  {single2000Count} dispo{single2000Count > 1 ? "s" : ""}
                </span>
              </div>
              <h3 className="font-display text-3xl font-extrabold uppercase text-white">
                Grosses Cotes · 2 000 F
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Sélections grosses cotes (3.00+) débloquées à l&apos;unité.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-orange-300 group-hover:translate-x-1 transition-transform">
              Voir les 2 000 F <ArrowRight className="h-4 w-4" />
            </div>
          </Link>

          {/* Pilier 4 : VIP Tout Inclus */}
          <Link
            href="/coupons?tab=vip"
            className="stadium-card-vip group rounded-3xl p-6 flex flex-col justify-between gap-5 hover:-translate-y-1 hover:shadow-glow-vip transition-all"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-vip-400/15 border border-vip-400/40 text-vip-300">
                  <Crown className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-vip-400/15 border border-vip-400/35 px-3 py-1 text-xs font-bold text-vip-300">
                  {vipCount} VIP actif{vipCount > 1 ? "s" : ""}
                </span>
              </div>
              <h3 className="font-display text-3xl font-extrabold uppercase text-white">
                VIP Tout Inclus
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Tous nos tickets VIP + tous les matchs 1 000 F et 2 000 F inclus.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-vip-300 group-hover:translate-x-1 transition-transform">
              {userIsVip ? "Ouvrir mes tickets VIP" : "Découvrir le VIP"}{" "}
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        </div>
      </section>

      {/* ABONNEMENTS VIP */}
      <section
        id="tarifs-vip"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10 scroll-mt-24"
      >
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-vip-400/15 border border-vip-400/35 px-3.5 py-1 text-xs font-extrabold uppercase tracking-widest text-vip-300">
            <Crown className="h-3.5 w-3.5" />
            Abonnements VIP
          </span>
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-white">
            Choisissez votre Pass VIP
          </h2>
          <p className="text-sm sm:text-base text-slate-400">
            Accès prépayé sans renouvellement automatique · Tous les tickets VIP et matchs uniques inclus.
          </p>
        </div>

        <VipPlansGrid plans={plans} />

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Activation immédiate après paiement SasPay
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Aucun prélèvement automatique
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Tous les matchs uniques (1 000 FCFA) inclus dans le VIP
          </span>
        </div>
      </section>
    </div>
  );
}

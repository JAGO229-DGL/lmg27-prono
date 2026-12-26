"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Crown, Flame, Sparkles, ArrowRight, MessageSquare, Clock } from "lucide-react";
import { CouponCard, type CouponDTO } from "./CouponCard";

type CategoryTab = "free" | "single" | "vip";

export function CouponsFeedClient({
  coupons,
  userIsVip,
  hasExpiredSingle = false,
  hasExpiredVip = false,
}: {
  coupons: CouponDTO[];
  userIsVip: boolean;
  hasExpiredSingle?: boolean;
  hasExpiredVip?: boolean;
}) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const [category, setCategory] = useState<CategoryTab>(() => {
    if (tabParam === "single" || tabParam === "vip" || tabParam === "free") {
      return tabParam;
    }
    return "free";
  });
  const [nowTs, setNowTs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (tabParam === "single" || tabParam === "vip" || tabParam === "free") {
      setCategory(tabParam);
    }
  }, [tabParam]);

  // Retire automatiquement tout coupon dès que l'heure du coup d'envoi est atteinte
  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const activeCoupons = useMemo(
    () =>
      coupons.filter((c) => {
        if (c.status !== "PENDING") return false;
        if (c.kickoffAt && new Date(c.kickoffAt).getTime() <= nowTs) {
          return false;
        }
        return true;
      }),
    [coupons, nowTs]
  );

  const freeList = useMemo(
    () => activeCoupons.filter((c) => c.accessType === "FREE"),
    [activeCoupons]
  );
  const singleList = useMemo(
    () => activeCoupons.filter((c) => c.accessType === "SINGLE"),
    [activeCoupons]
  );
  const vipList = useMemo(
    () => activeCoupons.filter((c) => c.accessType === "VIP"),
    [activeCoupons]
  );

  // Détecte aussi en temps réel si des coupons chargés viennent d'expirer côté navigateur
  const liveExpiredSingle = useMemo(
    () =>
      hasExpiredSingle ||
      coupons.some(
        (c) =>
          c.accessType === "SINGLE" &&
          c.status === "PENDING" &&
          c.kickoffAt &&
          new Date(c.kickoffAt).getTime() <= nowTs
      ),
    [coupons, nowTs, hasExpiredSingle]
  );

  const liveExpiredVip = useMemo(
    () =>
      hasExpiredVip ||
      coupons.some(
        (c) =>
          c.accessType === "VIP" &&
          c.status === "PENDING" &&
          c.kickoffAt &&
          new Date(c.kickoffAt).getTime() <= nowTs
      ),
    [coupons, nowTs, hasExpiredVip]
  );

  return (
    <div className="space-y-8">
      {/* 3 Gros Onglets Catégories (organisation maitredufoot.com) */}
      <div className="grid gap-3 sm:grid-cols-3">
        <button
          onClick={() => setCategory("free")}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition ${
            category === "free"
              ? "border-emerald-400/60 bg-emerald-500/15 shadow-lg"
              : "border-white/10 bg-stadium-850/90 hover:border-white/25"
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-xl font-extrabold uppercase text-white leading-tight">
              Gratuits ({freeList.length})
            </p>
            <p className="text-xs text-slate-400">Accès libre du jour</p>
          </div>
        </button>

        <button
          onClick={() => setCategory("single")}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition ${
            category === "single"
              ? "border-albiceleste-400/70 bg-albiceleste-500/15 shadow-glow"
              : "border-white/10 bg-stadium-850/90 hover:border-white/25"
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-albiceleste-500/20 text-albiceleste-300">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-xl font-extrabold uppercase text-white leading-tight">
              Matchs Uniques ({singleList.length})
            </p>
            <p className="text-xs text-slate-400">1 000 FCFA / match</p>
          </div>
        </button>

        <button
          onClick={() => setCategory("vip")}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left transition ${
            category === "vip"
              ? "border-vip-400/70 bg-vip-400/15 shadow-glow-vip"
              : "border-white/10 bg-stadium-850/90 hover:border-white/25"
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-vip-400/20 text-vip-300">
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-xl font-extrabold uppercase text-white leading-tight">
              Tickets VIP ({vipList.length})
            </p>
            <p className="text-xs text-slate-400">Réservé membres VIP</p>
          </div>
        </button>
      </div>

      {/* ONGLET 1 : GRATUITS (+ Matchs Uniques juste en dessous) */}
      {category === "free" && (
        <div className="space-y-10">
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="font-display text-3xl font-extrabold uppercase text-white">
                Pronostics Gratuits ({freeList.length})
              </h2>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-xs font-bold text-emerald-300">
                Accès libre
              </span>
            </div>

            {freeList.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {freeList.map((c) => (
                  <CouponCard key={c.id} coupon={c} />
                ))}
              </div>
            ) : (
              <div className="stadium-card rounded-3xl p-8 text-center text-sm text-slate-400">
                Aucun pronostic gratuit actif pour le moment — consultez nos matchs uniques ci-dessous.
              </div>
            )}
          </section>

          {singleList.length > 0 ? (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="font-display text-3xl font-extrabold uppercase text-white">
                  Matchs Uniques Grosses Cotes ({singleList.length})
                </h2>
                <span className="rounded-full bg-albiceleste-500/15 border border-albiceleste-400/35 px-3 py-1 text-xs font-bold text-albiceleste-300">
                  1 000 FCFA
                </span>
              </div>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {singleList.map((c) => (
                  <CouponCard key={c.id} coupon={c} />
                ))}
              </div>
            </section>
          ) : liveExpiredSingle ? (
            <section className="stadium-card rounded-3xl p-7 text-center space-y-2 border-albiceleste-400/30">
              <Clock className="mx-auto h-7 w-7 text-albiceleste-300" />
              <p className="font-display text-2xl font-extrabold uppercase text-white">
                Les événements des Matchs Uniques ont déjà débuté
              </p>
              <p className="text-sm text-slate-300 max-w-xl mx-auto">
                Les événements des coupons qui étaient disponibles ont déjà
                débuté. Patientez un peu, d&apos;autres coupons seront bientôt
                disponibles sur la plateforme.
              </p>
            </section>
          ) : null}
        </div>
      )}

      {/* ONGLET 2 : MATCHS UNIQUES (1 000 FCFA) */}
      {category === "single" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              Matchs Uniques ({singleList.length})
            </h2>
            <span className="rounded-full bg-albiceleste-500/15 border border-albiceleste-400/35 px-3 py-1 text-xs font-bold text-albiceleste-300">
              1 000 FCFA · Inclus dans le VIP
            </span>
          </div>

          {singleList.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {singleList.map((c) => (
                <CouponCard key={c.id} coupon={c} />
              ))}
            </div>
          ) : (
            <div className="stadium-card rounded-3xl p-10 text-center space-y-3 border-albiceleste-400/30">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-albiceleste-500/15 border border-albiceleste-400/35 text-albiceleste-300">
                <Clock className="h-7 w-7" />
              </div>
              <p className="font-display text-3xl font-extrabold uppercase text-white">
                {liveExpiredSingle
                  ? "Les événements ont déjà débuté"
                  : "Nouveaux coupons bientôt disponibles"}
              </p>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
                Les événements des coupons qui étaient disponibles ont déjà
                débuté. Patientez un peu, d&apos;autres coupons seront bientôt
                disponibles sur la plateforme.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ONGLET 3 : TICKETS VIP */}
      {category === "vip" && (
        <div>
          {!userIsVip ? (
            <div className="stadium-card-vip mx-auto max-w-2xl rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-glow-vip">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-vip-400/20 border border-vip-400/40 text-vip-300">
                <Crown className="h-8 w-8" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white">
                  Les coupons VIP sont réservés uniquement aux abonnés VIP.
                </h2>
                <p className="text-sm sm:text-base text-slate-300 max-w-lg mx-auto">
                  Pour devenir membre VIP et accéder à tous nos tickets gagnants
                  ainsi qu&apos;à tous les matchs uniques, cliquez sur le bouton
                  ci-dessous :
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href="/vip"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-vip-300 via-vip-400 to-vip-500 px-8 py-4 text-base font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 transition"
                >
                  <Crown className="h-5 w-5" />
                  Devenir VIP (dès 15 000 FCFA)
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </div>
            </div>
          ) : vipList.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="font-display text-3xl font-extrabold uppercase text-white">
                  Vos Tickets VIP ({vipList.length})
                </h2>
                <div className="flex items-center gap-2">
                  <Link
                    href="/chat-vip"
                    className="inline-flex items-center gap-1.5 rounded-full bg-vip-400 px-3.5 py-1 text-xs font-extrabold text-stadium-950 hover:bg-vip-300 transition"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Ouvrir le Chat VIP
                  </Link>
                  <span className="rounded-full bg-vip-400/20 border border-vip-400/40 px-3 py-1 text-xs font-bold text-vip-300">
                    Accès VIP Actif
                  </span>
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {vipList.map((c) => (
                  <CouponCard key={c.id} coupon={c} />
                ))}
              </div>
            </div>
          ) : (
            <div className="stadium-card-vip rounded-3xl p-10 text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-vip-400/15 border border-vip-400/40 text-vip-300">
                <Clock className="h-7 w-7" />
              </div>
              <p className="font-display text-3xl font-extrabold uppercase text-white">
                {liveExpiredVip
                  ? "Les événements ont déjà débuté"
                  : "Les événements ont déjà débuté — Nouveaux tickets VIP bientôt"}
              </p>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
                Les événements des coupons VIP qui étaient disponibles ont déjà
                débuté. Patientez un peu, d&apos;autres coupons VIP seront
                bientôt disponibles sur la plateforme.
              </p>
              <div className="pt-2">
                <Link
                  href="/chat-vip"
                  className="inline-flex items-center gap-2 rounded-2xl bg-vip-400 px-5 py-2.5 text-xs font-extrabold text-stadium-950 hover:bg-vip-300 transition"
                >
                  <MessageSquare className="h-4 w-4" />
                  Discuter dans le Chat Privé VIP
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Crown,
  Ticket,
  Receipt,
  Loader2,
  ShieldCheck,
  Calendar,
  ArrowRight,
  MessageSquare,
} from "lucide-react";
import { CouponCard, type CouponDTO } from "@/components/CouponCard";
import { PushAlertButton } from "@/components/PushAlertButton";
import { formatDateFr, formatFcfa } from "@/lib/plans";

interface AccountData {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    vipExpiresAt: string | null;
    isVip: boolean;
    vipDaysRemaining: number;
  };
  unlockedSingleCoupons: CouponDTO[];
  unlockedVipCoupons: CouponDTO[];
  transactions: {
    id: string;
    reference: string;
    type: string;
    amountFcfa: number;
    operator: string;
    phoneNumber: string;
    status: string;
    createdAt: string;
    vipPlan?: { name: string } | null;
    coupon?: { title: string } | null;
  }[];
}

export default function ComptePage() {
  const router = useRouter();
  const [data, setData] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/account");
      if (res.status === 401) {
        router.push("/connexion?redirect=/compte");
        return;
      }
      if (res.ok) {
        setData(await res.json());
      }
      setLoading(false);
    }
    load();
  }, [router]);

  if (loading || !data) {
    return (
      <div className="py-24 flex flex-col items-center gap-3 text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin text-albiceleste-400" />
        Chargement de ton espace membre...
      </div>
    );
  }

  const { user, unlockedSingleCoupons, unlockedVipCoupons, transactions } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      {/* Carte Profil & Statut */}
      <div
        className={`rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 ${
          user.role === "ADMIN"
            ? "stadium-card border-albiceleste-400/40"
            : user.isVip
              ? "stadium-card-vip shadow-glow-vip"
              : "stadium-card"
        }`}
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {user.role === "ADMIN" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-albiceleste-500/20 border border-albiceleste-400/40 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-albiceleste-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Administrateur
              </span>
            ) : user.isVip ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-vip-400/20 border border-vip-400/40 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-vip-300">
                <Crown className="h-3.5 w-3.5" />
                Membre VIP Actif
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-300">
                Membre Standard
              </span>
            )}
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-white">
            Bonjour, {user.name}
          </h1>
          <p className="text-sm text-slate-400">
            {user.email} {user.phone ? `· ${user.phone}` : ""}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-stadium-950/85 p-5 min-w-[260px] space-y-2">
          {user.role === "ADMIN" ? (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-albiceleste-300 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                Gestion LMG 27 Prono
              </p>
              <p className="text-sm text-slate-300">
                Compte administrateur (sans abonnement VIP). Gérez vos coupons, membres et paiements SasPay.
              </p>
              <Link
                href="/admin"
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-albiceleste-400 py-2.5 text-xs font-extrabold text-stadium-950 hover:bg-albiceleste-300 transition"
              >
                <ShieldCheck className="h-4 w-4" />
                Ouvrir l&apos;Espace Admin
              </Link>
              <Link
                href="/chat-vip"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-vip-400/40 bg-vip-400/15 py-2 text-xs font-bold text-vip-300 hover:bg-vip-400/25 transition"
              >
                <MessageSquare className="h-4 w-4" />
                Répondre dans le Chat VIP
              </Link>
            </>
          ) : user.isVip ? (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-vip-300 flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                Abonnement VIP actif
              </p>
              <p className="font-display text-3xl font-extrabold text-white">
                {user.vipDaysRemaining} jour{user.vipDaysRemaining > 1 ? "s" : ""} restant{user.vipDaysRemaining > 1 ? "s" : ""}
              </p>
              <p className="text-xs text-slate-400">
                Valable jusqu&apos;au {formatDateFr(user.vipExpiresAt)}
              </p>
              <Link
                href="/chat-vip"
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-vip-300 to-vip-500 py-2.5 text-xs font-extrabold text-stadium-950 hover:brightness-105 transition"
              >
                <MessageSquare className="h-4 w-4" />
                Accéder au Chat Privé VIP
              </Link>
              <Link
                href="/vip"
                className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-vip-300 hover:underline"
              >
                Prolonger mon abonnement <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-albiceleste-300">
                Accès VIP inactif
              </p>
              <p className="text-sm text-slate-300">
                Débloque tous nos tickets VIP et matchs uniques dès 15 000 FCFA / semaine.
              </p>
              <Link
                href="/vip"
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-vip-300 to-vip-500 py-2.5 text-xs font-extrabold text-stadium-950 hover:brightness-105 transition"
              >
                <Crown className="h-4 w-4" />
                Devenir VIP maintenant
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Bandeau d'activation des notifications Push téléphone pour les VIP actifs */}
      {user.isVip && user.role !== "ADMIN" && (
        <PushAlertButton variant="banner" />
      )}

      {/* Coupons VIP débloqués */}
      {unlockedVipCoupons.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-vip-400" />
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              Tes Tickets VIP ({unlockedVipCoupons.length})
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {unlockedVipCoupons.map((c) => (
              <CouponCard key={c.id} coupon={c} />
            ))}
          </div>
        </section>
      )}

      {/* Matchs Uniques achetés */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Ticket className="h-5 w-5 text-albiceleste-400" />
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              Mes Matchs Uniques Débloqués ({unlockedSingleCoupons.length})
            </h2>
          </div>
          <Link
            href="/coupons"
            className="text-sm font-bold text-albiceleste-300 hover:text-white"
          >
            Explorer les matchs →
          </Link>
        </div>

        {unlockedSingleCoupons.length === 0 ? (
          <div className="stadium-card rounded-3xl p-8 text-center space-y-3">
            <p className="text-slate-300 text-sm">
              Tu n&apos;as encore acheté aucun Match Unique.
            </p>
            <Link
              href="/coupons?tab=single"
              className="inline-flex items-center gap-2 rounded-xl bg-albiceleste-500/20 border border-albiceleste-400/35 px-4 py-2 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-500/30"
            >
              Découvrir les matchs uniques à 1 000 FCFA
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {unlockedSingleCoupons.map((c) => (
              <CouponCard key={c.id} coupon={c} />
            ))}
          </div>
        )}
      </section>

      {/* Historique des paiements SasPay */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-albiceleste-400" />
          <h2 className="font-display text-3xl font-extrabold uppercase text-white">
            Historique de mes paiements SasPay
          </h2>
        </div>

        <div className="stadium-card rounded-3xl overflow-hidden">
          {transactions.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">
              Aucune transaction enregistrée pour le moment.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-stadium-950/70 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Référence</th>
                    <th className="px-5 py-3.5">Offre</th>
                    <th className="px-5 py-3.5">Opérateur</th>
                    <th className="px-5 py-3.5">Montant</th>
                    <th className="px-5 py-3.5">Statut</th>
                    <th className="px-5 py-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-300">
                        {tx.reference}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-white">
                        {tx.type === "VIP"
                          ? tx.vipPlan?.name || "Abonnement VIP"
                          : tx.coupon?.title || "Match Unique"}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-300">
                        {tx.operator} ({tx.phoneNumber})
                      </td>
                      <td className="px-5 py-3.5 font-bold text-albiceleste-300">
                        {formatFcfa(tx.amountFcfa)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            tx.status === "PAID"
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                              : tx.status === "PENDING"
                                ? "bg-amber-500/15 text-amber-300 border border-amber-400/30"
                                : "bg-rose-500/15 text-rose-300 border border-rose-400/30"
                          }`}
                        >
                          {tx.status === "PAID"
                            ? "Payé"
                            : tx.status === "PENDING"
                              ? "En attente"
                              : tx.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-400">
                        {formatDateFr(tx.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

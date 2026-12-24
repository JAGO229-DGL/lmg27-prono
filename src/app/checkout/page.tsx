"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Crown,
  Ticket,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowLeft,
  Lock,
} from "lucide-react";
import { MOBILE_OPERATORS, type SasPayOperator } from "@/lib/saspay";
import { formatFcfa } from "@/lib/plans";

interface CheckoutItem {
  type: "VIP" | "SINGLE";
  title: string;
  subtitle: string;
  amountFcfa: number;
  planSlug?: string;
  couponId?: string;
}

interface InitiatedPayment {
  transaction: {
    id: string;
    reference: string;
    amountFcfa: number;
    currency: string;
    operator: string;
    phoneNumber: string;
    status: string;
  };
  gateway: {
    mode: "sandbox" | "production";
    externalReference: string;
    paymentUrl?: string;
    instructions: string;
  };
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const typeParam = (searchParams.get("type") || "VIP").toUpperCase();
  const planParam = searchParams.get("plan") || "vip-1w";
  const couponIdParam = searchParams.get("couponId") || "";

  const [user, setUser] = useState<{
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  } | null>(null);
  const [item, setItem] = useState<CheckoutItem | null>(null);
  const [loadingPage, setLoadingPage] = useState(true);

  const [operator, setOperator] = useState<SasPayOperator>("MTN_MOMO");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initiated, setInitiated] = useState<InitiatedPayment | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [paidSuccess, setPaidSuccess] = useState(false);

  useEffect(() => {
    async function load() {
      setLoadingPage(true);
      try {
        const meRes = await fetch("/api/auth/me");
        const meData = await meRes.json();
        if (meData.user) {
          setUser(meData.user);
          if (meData.user.phone) setPhoneNumber(meData.user.phone);
        }

        if (typeParam === "SINGLE" && couponIdParam) {
          const cRes = await fetch(`/api/coupons/${couponIdParam}`);
          const cData = await cRes.json();
          if (cRes.ok && cData.coupon) {
            setItem({
              type: "SINGLE",
              title: cData.coupon.title,
              subtitle: `Match Unique · ${cData.coupon.competition} · Cote ${cData.coupon.odds}`,
              amountFcfa: cData.coupon.priceFcfa,
              couponId: cData.coupon.id,
            });
          } else {
            setError("Coupon introuvable.");
          }
        } else {
          const pRes = await fetch("/api/plans");
          const pData = await pRes.json();
          const found = (pData.plans || []).find(
            (p: { slug: string }) => p.slug === planParam
          );
          const chosen = found || (pData.plans || [])[0];
          if (chosen) {
            setItem({
              type: "VIP",
              title: `Abonnement ${chosen.name}`,
              subtitle: `${chosen.durationDays} jours d'accès illimité à tous les coupons VIP`,
              amountFcfa: chosen.priceFcfa,
              planSlug: chosen.slug,
            });
          } else {
            setError("Formule VIP introuvable.");
          }
        }
      } catch {
        setError("Erreur lors du chargement de la commande.");
      } finally {
        setLoadingPage(false);
      }
    }
    load();
  }, [typeParam, planParam, couponIdParam]);

  async function handleInitiate(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/payments/saspay/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: item.type,
          planSlug: item.planSlug,
          couponId: item.couponId,
          operator,
          phoneNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible d'initier le paiement.");
        setSubmitting(false);
        return;
      }

      if (data.gateway?.paymentUrl) {
        window.location.href = data.gateway.paymentUrl;
        return;
      }

      setInitiated(data);
    } catch {
      setError("Erreur réseau lors de la connexion à SasPay.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSandboxAction(action: "confirm" | "cancel") {
    if (!initiated) return;
    setConfirming(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/saspay/sandbox-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: initiated.transaction.reference,
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur de confirmation.");
        setConfirming(false);
        return;
      }

      if (action === "cancel") {
        setInitiated(null);
        setError("Paiement annulé.");
        setConfirming(false);
        return;
      }

      setPaidSuccess(true);
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setConfirming(false);
    }
  }

  if (loadingPage) {
    return (
      <div className="py-24 flex flex-col items-center gap-3 text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin text-albiceleste-400" />
        Préparation de ton paiement SasPay...
      </div>
    );
  }

  const currentUrl = `/checkout?type=${typeParam}${
    typeParam === "SINGLE" ? `&couponId=${couponIdParam}` : `&plan=${planParam}`
  }`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 space-y-6">
      <Link
        href={typeParam === "SINGLE" ? "/coupons" : "/vip"}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-white transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour
      </Link>

      <div className="stadium-card rounded-3xl p-6 sm:p-8 space-y-6">
        {/* Résumé commande */}
        {item && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-albiceleste-400/25 bg-stadium-950/90 p-5">
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${
                  item.type === "VIP"
                    ? "border-vip-400/40 bg-vip-400/15 text-vip-300"
                    : "border-albiceleste-400/40 bg-albiceleste-500/15 text-albiceleste-300"
                }`}
              >
                {item.type === "VIP" ? (
                  <Crown className="h-6 w-6" />
                ) : (
                  <Ticket className="h-6 w-6" />
                )}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-albiceleste-300">
                  Récapitulatif de commande
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-white">
                  {item.title}
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">{item.subtitle}</p>
              </div>
            </div>
            <div className="sm:text-right shrink-0">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Total à payer
              </p>
              <p className="font-display text-3xl font-extrabold text-vip-300">
                {formatFcfa(item.amountFcfa)}
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm font-semibold text-rose-200">
            {error}
          </div>
        )}

        {/* Cas 1 : Pas connecté */}
        {!user ? (
          <div className="rounded-2xl border border-albiceleste-400/30 bg-albiceleste-500/10 p-6 text-center space-y-4">
            <Lock className="mx-auto h-8 w-8 text-albiceleste-300" />
            <div>
              <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                Connecte-toi pour lier cet achat à ton compte
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Ton abonnement VIP ou ton coupon débloqué restera accessible à tout moment dans ton espace membre.
              </p>
            </div>
            <Link
              href={`/connexion?redirect=${encodeURIComponent(currentUrl)}`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-albiceleste-400 px-6 py-3 text-sm font-extrabold text-stadium-950 hover:bg-albiceleste-300 transition"
            >
              Connexion / Inscription rapide
            </Link>
          </div>
        ) : paidSuccess ? (
          /* Cas 2 : Paiement confirmé */
          <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-6 text-center space-y-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
            <div>
              <h2 className="font-display text-3xl font-extrabold uppercase text-white">
                Paiement SasPay Confirmé !
              </h2>
              <p className="text-sm text-slate-200 mt-1">
                {item?.type === "VIP"
                  ? "Ton abonnement VIP est actif dès maintenant. Tous les tickets VIP et matchs uniques sont débloqués !"
                  : "Ton Match Unique est débloqué ! Tu peux le consulter immédiatement."}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href={item?.type === "VIP" ? "/coupons?tab=vip" : "/coupons?tab=single"}
                className="rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-extrabold text-stadium-950 hover:bg-emerald-400 transition"
              >
                Voir mes Tickets
              </Link>
              <Link
                href="/compte"
                className="rounded-2xl border border-white/20 px-6 py-3 text-sm font-bold text-white hover:bg-white/5 transition"
              >
                Mon Espace Membre
              </Link>
            </div>
          </div>
        ) : initiated ? (
          /* Cas 3 : Paiement initié (Sandbox / Validation Mobile) */
          <div className="rounded-2xl border border-albiceleste-400/35 bg-stadium-950/90 p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-vip-400/20 border border-vip-400/40 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-vip-300">
                SasPay · {initiated.gateway.mode === "sandbox" ? "Mode Sandbox" : "En attente"}
              </span>
              <span className="font-mono text-xs text-slate-400">
                Réf : {initiated.transaction.reference}
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                Confirme le paiement Mobile Money
              </h2>
              <p className="text-sm text-slate-300">
                {initiated.gateway.instructions}
              </p>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-slate-300 space-y-1">
                <p>
                  Opérateur :{" "}
                  <strong className="text-white">
                    {initiated.transaction.operator}
                  </strong>
                </p>
                <p>
                  Numéro :{" "}
                  <strong className="text-white">
                    {initiated.transaction.phoneNumber}
                  </strong>
                </p>
                <p>
                  Montant :{" "}
                  <strong className="text-vip-300">
                    {formatFcfa(initiated.transaction.amountFcfa)}
                  </strong>
                </p>
              </div>
            </div>

            {initiated.gateway.mode === "sandbox" && (
              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                <button
                  disabled={confirming}
                  onClick={() => handleSandboxAction("confirm")}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-extrabold text-stadium-950 hover:bg-emerald-400 disabled:opacity-60 transition"
                >
                  {confirming ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Simuler Paiement Validé
                </button>
                <button
                  disabled={confirming}
                  onClick={() => handleSandboxAction("cancel")}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/10 py-3.5 text-sm font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-60 transition"
                >
                  <XCircle className="h-4 w-4" />
                  Annuler
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Cas 4 : Formulaire choix opérateur Mobile Money SasPay */
          <form onSubmit={handleInitiate} className="space-y-6">
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-widest text-albiceleste-300">
                1. Choisis ton opérateur Mobile Money (SasPay)
              </label>
              <div className="grid grid-cols-2 gap-3">
                {MOBILE_OPERATORS.map((op) => {
                  const selected = operator === op.id;
                  return (
                    <button
                      type="button"
                      key={op.id}
                      onClick={() => setOperator(op.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-albiceleste-400 bg-albiceleste-500/15 shadow-glow"
                          : "border-white/10 bg-stadium-950/80 hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-white">
                          {op.shortName}
                        </span>
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: op.accent }}
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {op.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-albiceleste-300">
                2. Numéro de téléphone Mobile Money
              </label>
              <div className="relative">
                <Smartphone className="absolute left-3.5 top-3.5 h-5 w-5 text-albiceleste-400" />
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Ex: +225 07 01 23 45 67"
                  className="w-full rounded-2xl border border-white/15 bg-stadium-950 pl-11 pr-4 py-3.5 text-base font-semibold text-white placeholder-slate-500 focus:border-albiceleste-400 focus:outline-none"
                />
              </div>
              <p className="text-xs text-slate-400">
                Compte lié : <strong className="text-slate-200">{user.email}</strong>
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || !item}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-albiceleste-400 to-albiceleste-600 py-4 text-base font-extrabold text-white shadow-glow hover:from-albiceleste-300 hover:to-albiceleste-500 disabled:opacity-60 transition"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Connexion à SasPay...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-5 w-5" />
                  Payer {item ? formatFcfa(item.amountFcfa) : ""} avec SasPay
                </>
              )}
            </button>

            <p className="text-center text-xs text-slate-400">
              Transaction sécurisée via <strong className="text-white">SasPay</strong>. Déblocage automatique immédiatement après confirmation.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-slate-400">Chargement...</div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}

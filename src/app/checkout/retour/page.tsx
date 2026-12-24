"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  Crown,
  Ticket,
} from "lucide-react";

interface VerifyResponse {
  status: string;
  transaction?: {
    reference: string;
    type: string;
    amountFcfa: number;
    vipPlan?: { name: string } | null;
    coupon?: { id: string; title: string } | null;
  };
  error?: string;
}

function RetourContent() {
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref") || "";

  const [state, setState] = useState<VerifyResponse | null>(null);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (!ref) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function check(count: number) {
      try {
        const res = await fetch(
          `/api/payments/saspay/verify?ref=${encodeURIComponent(ref)}`,
          { cache: "no-store" }
        );
        const data: VerifyResponse = await res.json();
        if (!active) return;
        setState(data);
        setAttempts(count);

        if (data.status === "PENDING" && count < 15) {
          timer = setTimeout(() => check(count + 1), 3000);
        }
      } catch {
        if (active && count < 10) {
          timer = setTimeout(() => check(count + 1), 3000);
        }
      }
    }

    check(1);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [ref]);

  if (!ref) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <p className="text-slate-300">Référence de transaction manquante.</p>
        <Link
          href="/compte"
          className="inline-flex rounded-xl bg-albiceleste-500 px-5 py-2.5 text-sm font-bold text-stadium-950"
        >
          Mon Espace
        </Link>
      </div>
    );
  }

  const status = state?.status || "PENDING";
  const isVip = state?.transaction?.type === "VIP";

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <div className="stadium-card rounded-3xl p-8 text-center space-y-5">
        {status === "PAID" ? (
          <>
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
            <h1 className="font-display text-4xl font-extrabold uppercase text-white">
              Paiement Validé !
            </h1>
            <p className="text-sm text-slate-300">
              {isVip
                ? `Votre ${state?.transaction?.vipPlan?.name || "Abonnement VIP"} est actif ! Tous les tickets VIP et matchs uniques sont maintenant ouverts.`
                : `Votre Match Unique "${state?.transaction?.coupon?.title || ""}" est maintenant débloqué !`}
            </p>
            <p className="font-mono text-xs text-slate-400">Réf : {ref}</p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href={isVip ? "/coupons?tab=vip" : "/coupons?tab=single"}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-extrabold text-stadium-950 hover:bg-emerald-400 transition"
              >
                {isVip ? (
                  <Crown className="h-4 w-4" />
                ) : (
                  <Ticket className="h-4 w-4" />
                )}
                Ouvrir mes Tickets
              </Link>
              <Link
                href="/compte"
                className="rounded-2xl border border-white/20 px-5 py-3 text-sm font-bold text-white hover:bg-white/5 transition"
              >
                Mon Espace
              </Link>
            </div>
          </>
        ) : status === "FAILED" || status === "CANCELLED" ? (
          <>
            <XCircle className="mx-auto h-14 w-14 text-rose-400" />
            <h1 className="font-display text-4xl font-extrabold uppercase text-white">
              Paiement non finalisé
            </h1>
            <p className="text-sm text-slate-300">
              La transaction ({ref}) a été annulée ou refusée. Aucun montant n&apos;a été validé.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href="/vip"
                className="rounded-2xl bg-albiceleste-500 px-6 py-3 text-sm font-extrabold text-stadium-950"
              >
                Réessayer
              </Link>
              <Link
                href="/coupons"
                className="rounded-2xl border border-white/20 px-5 py-3 text-sm font-bold text-white"
              >
                Matchs du jour
              </Link>
            </div>
          </>
        ) : (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-albiceleste-400" />
            <h1 className="font-display text-3xl font-extrabold uppercase text-white">
              Vérification du paiement SasPay...
            </h1>
            <p className="text-sm text-slate-300">
              Nous confirmons votre transaction ({ref}) auprès de SasPay.
              {attempts >= 15 &&
                " Si vous venez de valider sur votre mobile, cliquez sur Actualiser dans quelques secondes."}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-xl border border-albiceleste-400/40 bg-albiceleste-500/15 px-5 py-2.5 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-500/25"
            >
              <RefreshCw className="h-4 w-4" />
              Actualiser le statut
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function CheckoutRetourPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-slate-400">Vérification...</div>
      }
    >
      <RetourContent />
    </Suspense>
  );
}

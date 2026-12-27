"use client";

import { useState } from "react";
import Link from "next/link";
import { X, ShieldAlert } from "lucide-react";

type LegalDoc = "cgu" | "privacy" | null;

export function Footer() {
  const [legalModal, setLegalModal] = useState<LegalDoc>(null);

  return (
    <>
      <footer className="mt-16 border-t border-albiceleste-400/15 bg-stadium-950">
        <div className="h-0.5 w-full albiceleste-stripe-bar opacity-60" />
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
          <div className="grid gap-8 lg:grid-cols-12 items-start">
            {/* Colonne gauche : Marque + description + liens légaux */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src="/images/lmg27-logo.png"
                  alt="LMG 27 Prono"
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-xl border border-albiceleste-400/50 object-cover"
                />
                <div>
                  <p className="font-display text-2xl font-extrabold tracking-wide text-white leading-none">
                    LMG <span className="text-albiceleste-400">27</span> PRONO
                  </p>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                    Pronostics &amp; Grosses Cotes
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
                Analyses gratuites quotidiennes, matchs uniques à{" "}
                <strong className="text-slate-200">1 000 FCFA</strong> et
                abonnements VIP (
                <strong className="text-slate-200">15k / 25k / 40k FCFA</strong>
                ). Paiement mobile sécurisé Afrique (MTN MoMo, Moov Money,
                Celtiis Cash, Orange Money, Wave) &amp; cartes via SasPay.
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setLegalModal("cgu")}
                  className="text-vip-300 underline underline-offset-4 hover:text-vip-200 transition"
                >
                  CGU &amp; Mentions légales
                </button>
                <button
                  type="button"
                  onClick={() => setLegalModal("privacy")}
                  className="text-albiceleste-300 underline underline-offset-4 hover:text-white transition"
                >
                  Confidentialité &amp; Remboursement
                </button>
                <Link
                  href="/coupons"
                  className="text-slate-400 hover:text-white transition"
                >
                  Matchs
                </Link>
                <Link
                  href="/direct"
                  className="text-slate-400 hover:text-white transition"
                >
                  En direct
                </Link>
                <Link
                  href="/resultats"
                  className="text-slate-400 hover:text-white transition"
                >
                  Résultats
                </Link>
                <Link
                  href="/chat-vip"
                  className="text-vip-300 hover:text-vip-200 transition"
                >
                  Chat VIP
                </Link>
              </div>
            </div>

            {/* Colonne droite : Encadré Jeu responsable & Transparence */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-rose-400/30 bg-rose-500/[0.08] p-5 space-y-2">
                <p className="inline-flex items-center gap-2 text-sm font-extrabold text-rose-300">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  🔞 Jeu responsable &amp; Transparence :
                </p>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  <strong>LMG 27 PRONO</strong> fournit exclusivement des
                  analyses sportives éditoriales et statistiques. Aucun gain
                  n&apos;est garanti. Les paris sportifs comportent des risques
                  de perte financière et sont réservés aux personnes majeures
                  (18+ / 21+ selon votre pays).
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} LMG 27 Prono. Tous droits réservés.</p>
            <p>Paiements sécurisés · Accès prépayé sans renouvellement automatique.</p>
          </div>
        </div>
      </footer>

      {/* Modales Légales (CGU / Confidentialité & Remboursement) */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stadium-950/90 backdrop-blur-md p-4"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl border border-albiceleste-400/30 bg-stadium-900 p-6 sm:p-7 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-white">
                {legalModal === "cgu"
                  ? "CGU & Mentions légales"
                  : "Confidentialité & Remboursement"}
              </h2>
              <button
                onClick={() => setLegalModal(null)}
                aria-label="Fermer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {legalModal === "cgu" ? (
              <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-white">1. Objet du service :</strong>{" "}
                  LMG 27 Prono propose des contenus numériques éditoriaux
                  (analyses sportives, pronostics gratuits, matchs uniques à
                  l&apos;unité et abonnements VIP prépayés). LMG 27 Prono n&apos;est
                  pas un opérateur de paris sportifs et n&apos;encaisse aucune mise
                  de jeu.
                </p>
                <p>
                  <strong className="text-white">2. Accès &amp; Majorité :</strong>{" "}
                  L&apos;utilisation du site est strictement réservée aux
                  personnes majeures (18 ans révolus, ou 21 ans selon la
                  législation en vigueur dans votre pays).
                </p>
                <p>
                  <strong className="text-white">3. Responsabilité :</strong>{" "}
                  Les pronostics publiés reposent sur une analyse sportive et ne
                  constituent en aucun cas une garantie de gain. Chaque membre
                  reste seul responsable de sa gestion de bankroll.
                </p>
                <p>
                  <strong className="text-white">4. Usage personnel :</strong>{" "}
                  Les captures, codes et accès VIP sont strictement personnels.
                  Toute revente ou partage public non autorisé peut entraîner la
                  suspension du compte.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-white">1. Données collectées :</strong>{" "}
                  Nous collectons uniquement les informations nécessaires à
                  votre compte (nom/pseudo, email, numéro Mobile Money si
                  renseigné) et au suivi de vos achats. Vos mots de passe sont
                  chiffrés et nous ne stockons aucune coordonnée bancaire.
                </p>
                <p>
                  <strong className="text-white">2. Paiements SasPay :</strong>{" "}
                  Les paiements sont traités directement par la passerelle
                  sécurisée SasPay. Les abonnements VIP (1 semaine, 2 semaines,
                  1 mois) sont <strong>prépayés sans prélèvement automatique</strong>.
                </p>
                <p>
                  <strong className="text-white">
                    3. Politique de remboursement :
                  </strong>{" "}
                  S&apos;agissant de contenus numériques livrés et débloqués
                  instantanément après validation du paiement, les achats de
                  Matchs Uniques et Pass VIP ne sont pas remboursables une fois
                  l&apos;accès activé. En cas de double débit technique ou
                  d&apos;accès non activé après paiement confirmé, contactez
                  notre <strong>Support Email</strong> avec votre référence de
                  transaction : nous régularisons sous 24h.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

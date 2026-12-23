import Link from "next/link";
import { ShieldCheck, Smartphone } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-albiceleste-400/15 bg-stadium-950">
      <div className="h-0.5 w-full albiceleste-stripe-bar opacity-60" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/images/lmg27-jersey.jpg"
                alt="LMG 27 Prono"
                className="h-12 w-12 rounded-xl border border-albiceleste-400/50 object-cover"
              />
              <div>
                <p className="font-display text-2xl font-extrabold tracking-wide text-white">
                  LMG <span className="text-albiceleste-400">27</span> PRONO
                </p>
                <p className="text-xs text-slate-400">
                  Pronostics Sportifs Officiels
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Analyses gratuites quotidiennes, matchs uniques à 1 000 FCFA et
              abonnements VIP tout inclus sur LMG 27 Prono.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-albiceleste-300">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/coupons" className="hover:text-albiceleste-300 transition">
                  Matchs du jour
                </Link>
              </li>
              <li>
                <Link href="/direct" className="hover:text-albiceleste-300 transition">
                  Matchs en direct
                </Link>
              </li>
              <li>
                <Link href="/resultats" className="hover:text-albiceleste-300 transition">
                  Nos Résultats
                </Link>
              </li>
              <li>
                <Link href="/vip" className="hover:text-albiceleste-300 transition">
                  Abonnements VIP
                </Link>
              </li>
              <li>
                <Link href="/compte" className="hover:text-albiceleste-300 transition">
                  Mon espace membre
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-albiceleste-300">
              Paiement Instantané
            </h3>
            <div className="rounded-2xl border border-albiceleste-400/20 bg-stadium-900/70 p-4 space-y-2.5">
              <p className="inline-flex items-center gap-2 text-sm font-bold text-white">
                <Smartphone className="h-4 w-4 text-albiceleste-400" />
                Propulsé par SasPay
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Paiement mobile rapide en FCFA avec activation automatique de ton
                accès VIP ou de ton match unique.
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs text-emerald-300 font-medium">
                <ShieldCheck className="h-4 w-4" />
                Accès prépayé sans renouvellement automatique
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} LMG 27 Prono. Tous droits réservés.</p>
          <p className="text-center sm:text-right">
            Les paris sportifs comportent des risques. Réservé aux personnes majeures (18+). Jouez responsable.
          </p>
        </div>
      </div>
    </footer>
  );
}

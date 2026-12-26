import Link from "next/link";
import { Crown, Lock, MessageSquare, ArrowRight, ShieldCheck } from "lucide-react";
import { getCurrentUser, isVipActive } from "@/lib/auth";
import { VipChatClient } from "@/components/VipChatClient";

export const dynamic = "force-dynamic";

export default async function ChatVipPage() {
  const user = await getCurrentUser();
  const isAdmin = user?.role === "ADMIN";
  const hasAccess = Boolean(user && (isAdmin || isVipActive(user.vipExpiresAt)));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="stadium-card-vip albiceleste-stripes rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-vip-300">
            <Crown className="h-4 w-4" />
            Espace Exclusif Membres VIP
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-white flex items-center gap-3">
            <MessageSquare className="h-8 w-8 text-vip-400" />
            Chat Privé VIP
          </h1>
          <p className="text-sm text-slate-300">
            Discutez en direct avec l&apos;administrateur LMG 27 et les membres
            du Club VIP.
          </p>
        </div>

        {isAdmin && (
          <Link
            href="/admin"
            className="shrink-0 inline-flex items-center gap-2 rounded-2xl border border-albiceleste-400/40 bg-albiceleste-500/15 px-4 py-2.5 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-500/25 transition"
          >
            <ShieldCheck className="h-4 w-4" />
            Retour Admin
          </Link>
        )}
      </div>

      {hasAccess && user ? (
        <VipChatClient
          currentUserId={user.id}
          currentUserRole={user.role}
        />
      ) : (
        <div className="stadium-card-vip mx-auto max-w-2xl rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-glow-vip">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-vip-400/20 border border-vip-400/40 text-vip-300">
            <Lock className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white">
              Le Chat Privé est réservé uniquement aux abonnés VIP.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-lg mx-auto">
              Activez votre Pass VIP (1 semaine, 2 semaines ou 1 mois) pour
              accéder au chat en direct avec l&apos;administrateur LMG 27 ainsi
              qu&apos;à tous les coupons VIP et matchs uniques.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/vip"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-vip-300 via-vip-400 to-vip-500 px-8 py-4 text-base font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 transition"
            >
              <Crown className="h-5 w-5" />
              Devenir VIP (dès 15 000 FCFA)
              <ArrowRight className="h-5 w-5" />
            </Link>
            {!user && (
              <Link
                href="/connexion?redirect=/chat-vip"
                className="rounded-2xl border border-white/20 px-6 py-4 text-sm font-bold text-white hover:bg-white/5 transition"
              >
                Déjà VIP ? Se connecter
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

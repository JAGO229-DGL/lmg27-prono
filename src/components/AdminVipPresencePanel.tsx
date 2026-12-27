"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Activity,
  Crown,
  Ticket,
  LogIn,
  LogOut,
  Eye,
  Copy,
  RefreshCw,
  Clock,
  Phone,
  Mail,
} from "lucide-react";

export interface VipPresenceMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isVipActive: boolean;
  vipDaysRemaining: number;
  vipExpiresAt: string | null;
  online: boolean;
  isTakingCoupon: boolean;
  currentPath: string | null;
  currentAction: string | null;
  lastLoginAt: string | null;
  lastSeenAt: string | null;
  lastLogoutAt: string | null;
}

export interface VipPresenceLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  eventType: string;
  detail: string | null;
  path: string | null;
  createdAt: string;
}

export interface VipPresenceData {
  onlineCount: number;
  takingCouponCount: number;
  activeVipCount: number;
  couponTakes24h: number;
  vips: VipPresenceMember[];
  logs: VipPresenceLog[];
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(d);
}

function formatRelative(iso: string | null): string {
  if (!iso) return "Jamais";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 15) return "À l'instant";
  if (diffSec < 60) return `Il y a ${diffSec} s`;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `Il y a ${min} min`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `Il y a ${hrs} h`;
  const days = Math.floor(hrs / 24);
  return `Il y a ${days} j`;
}

export function AdminVipPresencePanel({
  onOnlineCountChange,
}: {
  onOnlineCountChange?: (count: number) => void;
}) {
  const [data, setData] = useState<VipPresenceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedVipId, setSelectedVipId] = useState<string>("ALL");

  const fetchPresence = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const res = await fetch("/api/admin/vip-presence", {
          cache: "no-store",
        });
        if (res.ok) {
          const json: VipPresenceData = await res.json();
          setData(json);
          onOnlineCountChange?.(json.onlineCount);
        }
      } catch {
        // ignore network hiccup
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onOnlineCountChange]
  );

  useEffect(() => {
    fetchPresence(false);
    const interval = setInterval(() => fetchPresence(false), 10_000);
    return () => clearInterval(interval);
  }, [fetchPresence]);

  if (loading) {
    return (
      <div className="stadium-card rounded-3xl p-10 text-center text-sm text-slate-400">
        Chargement de la présence VIP en direct…
      </div>
    );
  }

  const vips = data?.vips || [];
  const logs = data?.logs || [];
  const filteredLogs =
    selectedVipId === "ALL"
      ? logs
      : logs.filter((l) => l.userId === selectedVipId);

  return (
    <div className="space-y-6">
      {/* En-tête + bouton actualiser */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-extrabold uppercase text-white flex items-center gap-2.5">
            <Activity className="h-6 w-6 text-emerald-400" />
            Présence &amp; Activité VIP en Direct
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Actualisation automatique toutes les 10 secondes · Connexions, reconnexions, prises de coupons et déconnexions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchPresence(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-albiceleste-400/35 bg-albiceleste-500/15 px-3.5 py-2 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-500/25 disabled:opacity-60 transition"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          Actualiser maintenant
        </button>
      </div>

      {/* 3 KPIs temps réel */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stadium-card rounded-2xl p-5 space-y-1 border border-emerald-400/25">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
            VIP en ligne maintenant
          </p>
          <p className="font-display text-4xl font-extrabold text-emerald-300">
            {data?.onlineCount ?? 0}
          </p>
          <p className="text-[11px] text-slate-400">
            Sur {data?.activeVipCount ?? 0} abonné(s) VIP actif(s)
          </p>
        </div>

        <div className="stadium-card-vip rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-vip-300 flex items-center gap-1.5">
            <Ticket className="h-4 w-4 text-vip-400" />
            En train de prendre un coupon
          </p>
          <p className="font-display text-4xl font-extrabold text-vip-300">
            {data?.takingCouponCount ?? 0}
          </p>
          <p className="text-[11px] text-slate-300">
            Ouverture capture ou copie de code en cours
          </p>
        </div>

        <div className="stadium-card rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Copy className="h-4 w-4 text-albiceleste-400" />
            Prises de coupons (24h)
          </p>
          <p className="font-display text-4xl font-extrabold text-albiceleste-300">
            {data?.couponTakes24h ?? 0}
          </p>
          <p className="text-[11px] text-slate-400">
            Vues de captures et codes copiés par vos VIP
          </p>
        </div>
      </div>

      {/* Cartes individuelles par abonné VIP */}
      <div className="stadium-card rounded-3xl overflow-hidden">
        <div className="border-b border-white/10 px-6 py-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-2xl font-extrabold uppercase text-white flex items-center gap-2">
            <Crown className="h-5 w-5 text-vip-400" />
            Statut en ligne de chaque abonné VIP ({vips.length})
          </h3>
        </div>

        {vips.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Aucun abonné VIP enregistré pour le moment. Dès qu&apos;un membre active un Pass VIP, sa présence en ligne apparaîtra ici en temps réel.
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {vips.map((v) => (
              <div
                key={v.id}
                className={`p-5 space-y-3 transition ${
                  v.isTakingCoupon
                    ? "bg-vip-400/[0.06]"
                    : v.online
                      ? "bg-emerald-500/[0.04]"
                      : "hover:bg-white/[0.02]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${
                          v.online
                            ? "bg-emerald-500/20 border border-emerald-400/40 text-emerald-300"
                            : "bg-white/5 border border-white/10 text-slate-400"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            v.online
                              ? "bg-emerald-400 animate-pulse"
                              : "bg-slate-500"
                          }`}
                        />
                        {v.online ? "En ligne" : "Hors ligne"}
                      </span>

                      <span className="font-bold text-white text-base">
                        {v.name}
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                          v.isVipActive
                            ? "bg-vip-400/20 text-vip-300 border border-vip-400/35"
                            : "bg-rose-500/15 text-rose-300 border border-rose-400/30"
                        }`}
                      >
                        {v.isVipActive
                          ? `VIP · ${v.vipDaysRemaining} j restants`
                          : "VIP expiré"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5 text-albiceleste-400" />
                        {v.email}
                      </span>
                      {v.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-emerald-400" />
                          {v.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedVipId((cur) => (cur === v.id ? "ALL" : v.id))
                    }
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      selectedVipId === v.id
                        ? "border-albiceleste-400 bg-albiceleste-400 text-stadium-950"
                        : "border-white/15 bg-white/5 text-slate-300 hover:text-white"
                    }`}
                  >
                    {selectedVipId === v.id
                      ? "Afficher tout le journal"
                      : "Voir son historique"}
                  </button>
                </div>

                {/* Bandeau d'action en direct */}
                {v.online && v.currentAction && (
                  <div
                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold flex items-center gap-2 ${
                      v.isTakingCoupon
                        ? "border-vip-400/45 bg-vip-400/15 text-vip-200"
                        : "border-albiceleste-400/30 bg-albiceleste-500/10 text-albiceleste-200"
                    }`}
                  >
                    {v.isTakingCoupon ? (
                      <Ticket className="h-4 w-4 text-vip-300 shrink-0" />
                    ) : (
                      <Eye className="h-4 w-4 text-albiceleste-300 shrink-0" />
                    )}
                    <span>{v.currentAction}</span>
                  </div>
                )}

                {/* Dates : Connexion / Reconnexion, Déconnexion, Dernière activité */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl border border-white/10 bg-stadium-950/75 px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/90 flex items-center gap-1">
                      <LogIn className="h-3 w-3" />
                      Connecté / Revenu le
                    </p>
                    <p className="font-semibold text-white mt-0.5">
                      {formatDateTime(v.lastLoginAt)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-stadium-950/75 px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-rose-300/90 flex items-center gap-1">
                      <LogOut className="h-3 w-3" />
                      Dernière déconnexion
                    </p>
                    <p className="font-semibold text-white mt-0.5">
                      {v.online
                        ? "Actuellement connecté"
                        : formatDateTime(v.lastLogoutAt)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-stadium-950/75 px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Clock className="h-3 w-3 text-albiceleste-400" />
                      Dernière activité
                    </p>
                    <p className="font-semibold text-white mt-0.5">
                      {formatRelative(v.lastSeenAt)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Journal chronologique complet */}
      <div className="stadium-card rounded-3xl overflow-hidden">
        <div className="border-b border-white/10 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-2xl font-extrabold uppercase text-white">
            Journal en direct ({filteredLogs.length})
          </h3>

          {vips.length > 0 && (
            <select
              value={selectedVipId}
              onChange={(e) => setSelectedVipId(e.target.value)}
              className="rounded-xl border border-white/15 bg-stadium-950 px-3 py-1.5 text-xs font-bold text-white"
            >
              <option value="ALL">Tous les abonnés VIP</option>
              {vips.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.email})
                </option>
              ))}
            </select>
          )}
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Aucune activité enregistrée pour le moment. Les connexions, reconnexions, prises de coupons et déconnexions des abonnés VIP apparaîtront ici automatiquement.
          </div>
        ) : (
          <div className="divide-y divide-white/5 max-h-[460px] overflow-y-auto">
            {filteredLogs.map((log) => {
              const isConnect =
                log.eventType === "LOGIN" || log.eventType === "RECONNECT";
              const isLogout = log.eventType === "LOGOUT";
              const isCopy = log.eventType === "COUPON_COPY";

              return (
                <div
                  key={log.id}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-white/[0.02]"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border ${
                        isConnect
                          ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                          : isLogout
                            ? "border-rose-400/35 bg-rose-500/15 text-rose-300"
                            : isCopy
                              ? "border-vip-400/40 bg-vip-400/15 text-vip-300"
                              : "border-albiceleste-400/35 bg-albiceleste-500/15 text-albiceleste-300"
                      }`}
                    >
                      {isConnect ? (
                        <LogIn className="h-3.5 w-3.5" />
                      ) : isLogout ? (
                        <LogOut className="h-3.5 w-3.5" />
                      ) : isCopy ? (
                        <Copy className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white">
                          {log.userName}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                            isConnect
                              ? "bg-emerald-500/15 text-emerald-300"
                              : isLogout
                                ? "bg-rose-500/15 text-rose-300"
                                : isCopy
                                  ? "bg-vip-400/15 text-vip-300"
                                  : "bg-albiceleste-500/15 text-albiceleste-300"
                          }`}
                        >
                          {log.eventType === "RECONNECT"
                            ? "Reconnexion"
                            : log.eventType === "LOGIN"
                              ? "Connexion"
                              : isLogout
                                ? "Déconnexion"
                                : isCopy
                                  ? "Code copié"
                                  : "Coupon ouvert"}
                        </span>
                      </div>
                      <p className="text-slate-300 mt-0.5">
                        {log.detail || log.path || "Activité sur le site"}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 font-mono text-[11px] text-slate-400">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

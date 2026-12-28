"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  UploadCloud,
  Ticket,
  Users,
  Settings,
  Loader2,
  CheckCircle2,
  XCircle,
  Trash2,
  Crown,
  Banknote,
  Save,
  Image as ImageIcon,
  Mail,
  Pencil,
  X,
  Trophy,
  Clock,
  MessageSquare,
  Activity,
  Megaphone,
} from "lucide-react";
import { formatDateFr, formatFcfa, formatShortDateFr } from "@/lib/plans";
import type { CouponDTO } from "@/components/CouponCard";
import type { PublicSiteSettings } from "@/lib/settings";
import { AdminVipPresencePanel } from "@/components/AdminVipPresencePanel";
import { AdminVipBroadcastPanel } from "@/components/AdminVipBroadcastPanel";

type TabKey = "coupons" | "presence" | "payments" | "support" | "settings";
type PeriodKey = "yesterday" | "today" | "week" | "month" | "all";

interface AdminCouponRow extends CouponDTO {
  isExpired?: boolean;
  isScheduled?: boolean;
}

interface SupportRow {
  id: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

interface OverviewData {
  period: string;
  saspayMode: string;
  kpis: {
    totalRevenueFcfa: number;
    paidTransactions: number;
    singleSalesCount: number;
    vipSalesCount: number;
    newUsersCount: number;
    totalUsers: number;
    activeVipCount: number;
    couponsCount: number;
  };
  users: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    vipExpiresAt: string | null;
    createdAt: string;
    _count: { purchases: number; transactions: number };
  }[];
  transactions: {
    id: string;
    reference: string;
    type: string;
    amountFcfa: number;
    operator: string;
    phoneNumber: string;
    status: string;
    createdAt: string;
    user: { name: string; email: string };
    vipPlan?: { name: string } | null;
    coupon?: { title: string } | null;
  }[];
}

interface PlanRow {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  durationDays: number;
  priceFcfa: number;
  savingsText: string | null;
}

function toDatetimeLocal(value?: string | Date | null): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function presetTomorrowAt(hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hour, 0, 0, 0);
  return toDatetimeLocal(d);
}

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("coupons");
  const [couponFilter, setCouponFilter] = useState<
    "ALL" | "FREE" | "SINGLE_1000" | "SINGLE_2000" | "VIP"
  >("ALL");
  const [period, setPeriod] = useState<PeriodKey>("all");
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [coupons, setCoupons] = useState<AdminCouponRow[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [settings, setSettings] = useState<PublicSiteSettings | null>(null);
  const [supportMessages, setSupportMessages] = useState<SupportRow[]>([]);
  const [vipOnlineCount, setVipOnlineCount] = useState<number>(0);
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  // Formulaire publication coupon (colonne gauche)
  const [title, setTitle] = useState("");
  const [sport, setSport] = useState("Football");
  const [competition, setCompetition] = useState("Multi-Ligues");
  const [odds, setOdds] = useState("");
  const [riskLevel, setRiskLevel] = useState("SAFE");
  const [bookmaker, setBookmaker] = useState("1xBet");
  const [stakePercent, setStakePercent] = useState("3");
  const [accessType, setAccessType] = useState<"VIP" | "SINGLE" | "FREE">("VIP");
  const [priceFcfa, setPriceFcfa] = useState("1000");
  const [bookmakerCode, setBookmakerCode] = useState("");
  const [kickoffAt, setKickoffAt] = useState("");
  const [publishAt, setPublishAt] = useState("");
  const [matches, setMatches] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  // Modale d'édition rapide d'un coupon
  const [editing, setEditing] = useState<AdminCouponRow | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCompetition, setEditCompetition] = useState("");
  const [editOdds, setEditOdds] = useState("");
  const [editBookmaker, setEditBookmaker] = useState("1xBet");
  const [editBookmakerCode, setEditBookmakerCode] = useState("");
  const [editRiskLevel, setEditRiskLevel] = useState("SAFE");
  const [editStakePercent, setEditStakePercent] = useState("3");
  const [editAccessType, setEditAccessType] = useState<"VIP" | "SINGLE" | "FREE">("VIP");
  const [editPriceFcfa, setEditPriceFcfa] = useState("1000");
  const [editKickoffAt, setEditKickoffAt] = useState("");
  const [editMatches, setEditMatches] = useState("");
  const [editNote, setEditNote] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Modale de confirmation de suppression (remplace window.confirm bloqué sur certains navigateurs)
  const [confirmAction, setConfirmAction] = useState<
    | null
    | { kind: "single"; id: string; title: string }
    | { kind: "expired"; count: number }
    | { kind: "all"; count: number }
  >(null);
  const [deleting, setDeleting] = useState(false);

  // Sécurité Admin
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [savingSecurity, setSavingSecurity] = useState(false);

  const loadAll = useCallback(
    async (selectedPeriod: PeriodKey = period) => {
      try {
        const ovRes = await fetch(
          `/api/admin/overview?period=${selectedPeriod}`,
          { cache: "no-store" }
        );
        if (ovRes.status === 401 || ovRes.status === 403) {
          router.push("/connexion?redirect=/admin");
          return;
        }
        if (!ovRes.ok) {
          setLoading(false);
          return;
        }

        const [ovData, cRes, pRes, sRes, supRes, presRes] = await Promise.all([
          ovRes.json(),
          fetch("/api/coupons?includeExpired=true", { cache: "no-store" }),
          fetch("/api/plans", { cache: "no-store" }),
          fetch("/api/settings", { cache: "no-store" }),
          fetch("/api/support", { cache: "no-store" }),
          fetch("/api/admin/vip-presence", { cache: "no-store" }),
        ]);

        if (ovData && ovData.kpis) {
          setOverview(ovData);
        }
        if (cRes.ok) {
          const cData = await cRes.json();
          setCoupons(Array.isArray(cData.coupons) ? cData.coupons : []);
        }
        if (pRes.ok) {
          const pData = await pRes.json();
          setPlans(Array.isArray(pData.plans) ? pData.plans : []);
        }
        if (sRes.ok) {
          const sData = await sRes.json();
          setSettings(sData.settings || null);
        }
        if (supRes.ok) {
          const supData = await supRes.json();
          setSupportMessages(
            Array.isArray(supData.messages) ? supData.messages : []
          );
        }
        if (presRes.ok) {
          const presData = await presRes.json();
          setVipOnlineCount(presData.onlineCount || 0);
        }
      } catch (err) {
        console.error("Admin loadAll error:", err);
      } finally {
        setLoading(false);
      }
    },
    [router, period]
  );

  useEffect(() => {
    loadAll(period);
  }, [loadAll, period]);

  function notify(type: "ok" | "err", msg: string) {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 4500);
  }

  function openEditModal(c: AdminCouponRow) {
    setEditing(c);
    setEditTitle(c.title);
    setEditCompetition(c.competition);
    setEditOdds(c.odds);
    setEditBookmaker(c.bookmaker || "1xBet");
    setEditBookmakerCode(c.bookmakerCode || "");
    setEditRiskLevel((c.riskLevel || "SAFE").toUpperCase());
    setEditStakePercent(c.stakePercent || "3");
    setEditAccessType(c.accessType as "VIP" | "SINGLE" | "FREE");
    setEditPriceFcfa(String(c.priceFcfa || 1000));
    setEditKickoffAt(toDatetimeLocal(c.kickoffAt));
    setEditMatches(c.matches || "");
    setEditNote(c.note || "");
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/coupons/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          competition: editCompetition,
          odds: editOdds,
          bookmaker: editBookmaker,
          bookmakerCode: editBookmakerCode,
          riskLevel: editRiskLevel,
          stakePercent: editStakePercent,
          accessType: editAccessType,
          priceFcfa:
            editAccessType === "SINGLE" ? Number(editPriceFcfa || 1000) : 0,
          kickoffAt: editKickoffAt
            ? new Date(editKickoffAt).toISOString()
            : "",
          matches: editMatches,
          note: editNote,
        }),
      });
      if (res.ok) {
        notify("ok", "Coupon modifié avec succès !");
        setEditing(null);
        await loadAll();
      } else {
        notify("err", "Erreur lors de la modification.");
      }
    } finally {
      setSavingEdit(false);
    }
  }

  async function handlePublishCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      notify("err", "Sélectionne d'abord la capture d'écran de ton coupon.");
      return;
    }

    setPublishing(true);
    try {
      const fd = new FormData();
      fd.append("screenshot", file);
      fd.append("title", title);
      fd.append("sport", sport);
      fd.append("competition", competition);
      fd.append("odds", odds);
      fd.append("riskLevel", riskLevel);
      fd.append("bookmaker", bookmaker);
      fd.append("stakePercent", stakePercent);
      fd.append("accessType", accessType);
      fd.append("priceFcfa", accessType === "SINGLE" ? priceFcfa : "0");
      fd.append("bookmakerCode", bookmakerCode);
      fd.append("kickoffAt", kickoffAt ? new Date(kickoffAt).toISOString() : "");
      fd.append("publishAt", publishAt ? new Date(publishAt).toISOString() : "");
      fd.append("matches", matches);
      fd.append("note", note);
      fd.append("isFeatured", "true");

      const res = await fetch("/api/coupons", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Erreur lors de la publication.");
      } else {
        notify(
          "ok",
          publishAt
            ? "Coupon programmé ! Il apparaîtra automatiquement à l'heure choisie."
            : "Coupon publié en ligne avec succès !"
        );
        setTitle("");
        setOdds("");
        setBookmakerCode("");
        setMatches("");
        setNote("");
        setPublishAt("");
        setFile(null);
        setFilePreview(null);
        await loadAll();
      }
    } catch {
      notify("err", "Erreur réseau.");
    } finally {
      setPublishing(false);
    }
  }

  async function updateCouponStatus(
    id: string,
    status: "PENDING" | "WON" | "LOST"
  ) {
    const res = await fetch(`/api/coupons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(
        "ok",
        status === "WON"
          ? "Ticket validé ✓ (ajouté à Résultats) !"
          : status === "LOST"
            ? "Ticket marqué Perdu."
            : "Ticket remis En cours."
      );
      await loadAll();
    }
  }

  function requestDeleteCoupon(c: AdminCouponRow) {
    setConfirmAction({ kind: "single", id: c.id, title: c.title });
  }

  function requestDeleteExpired() {
    setConfirmAction({ kind: "expired", count: expiredCount });
  }

  function requestDeleteAll() {
    setConfirmAction({ kind: "all", count: coupons.length });
  }

  async function executeConfirmedDelete() {
    if (!confirmAction) return;
    setDeleting(true);
    try {
      let url = "";
      if (confirmAction.kind === "single") {
        url = `/api/coupons/${confirmAction.id}`;
      } else if (confirmAction.kind === "expired") {
        url = "/api/coupons/expired";
      } else {
        url = "/api/coupons/all";
      }

      const res = await fetch(url, { method: "DELETE" });
      let data: { deletedCount?: number; error?: string } = {};
      try {
        data = await res.json();
      } catch {
        // ignore non-json
      }

      if (!res.ok) {
        notify(
          "err",
          data.error || `Erreur lors de la suppression (HTTP ${res.status}).`
        );
      } else if (confirmAction.kind === "single") {
        setCoupons((prev) => prev.filter((item) => item.id !== confirmAction.id));
        notify("ok", "Coupon supprimé définitivement.");
        setConfirmAction(null);
        await loadAll();
      } else if (confirmAction.kind === "expired") {
        notify("ok", `${data.deletedCount ?? 0} coupon(s) expiré(s) supprimé(s).`);
        setConfirmAction(null);
        await loadAll();
      } else {
        setCoupons([]);
        notify(
          "ok",
          `Tous les coupons (${data.deletedCount ?? confirmAction.count}) ont été supprimés.`
        );
        setConfirmAction(null);
        await loadAll();
      }
    } catch {
      notify("err", "Erreur réseau lors de la suppression. Réessayez.");
    } finally {
      setDeleting(false);
    }
  }

  async function grantVipDays(userId: string, days: number) {
    const res = await fetch("/api/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, days }),
    });
    if (res.ok) {
      notify(
        "ok",
        days > 0 ? `VIP prolongé de +${days} jours.` : "Statut VIP révoqué."
      );
      await loadAll();
    }
  }

  async function savePlan(plan: PlanRow) {
    const res = await fetch("/api/plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: plan.id,
        name: plan.name,
        subtitle: plan.subtitle,
        priceFcfa: Number(plan.priceFcfa),
        savingsText: plan.savingsText || "",
      }),
    });
    if (res.ok) {
      notify("ok", `Formule "${plan.name}" mise à jour.`);
      await loadAll();
    } else {
      notify("err", "Erreur lors de la mise à jour du tarif.");
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      notify("ok", "Paramètres du site enregistrés !");
      router.refresh();
    } else {
      notify("err", "Erreur lors de l'enregistrement.");
    }
  }

  async function toggleSupportStatus(id: string, status: "OPEN" | "RESOLVED") {
    const res = await fetch("/api/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      notify(
        "ok",
        status === "RESOLVED" ? "Demande marquée traitée." : "Demande rouverte."
      );
      await loadAll();
    }
  }

  async function deleteSupportMsg(id: string) {
    const res = await fetch(`/api/support?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("ok", "Message supprimé.");
      await loadAll();
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingSecurity(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          ...(newAdminEmail.trim() ? { newEmail: newAdminEmail.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Erreur lors de la mise à jour.");
      } else {
        notify("ok", "Identifiants Admin mis à jour avec succès !");
        setCurrentPassword("");
        setNewPassword("");
        setNewAdminEmail("");
      }
    } finally {
      setSavingSecurity(false);
    }
  }

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center gap-3 text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin text-vip-400" />
        <span>Chargement du Back-office Admin LMG 27...</span>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="py-24 flex flex-col items-center gap-4 text-center px-4">
        <p className="text-sm text-slate-300">
          Impossible de charger le Back-office Admin pour le moment.
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            loadAll(period);
          }}
          className="rounded-xl bg-albiceleste-400 px-5 py-2.5 text-sm font-extrabold text-stadium-950 hover:bg-albiceleste-300 transition"
        >
          Réessayer
        </button>
      </div>
    );
  }

  const openSupportCount = supportMessages.filter(
    (m) => m.status === "OPEN"
  ).length;
  const expiredCount = coupons.filter((c) => c.isExpired).length;
  const freeCouponsCount = coupons.filter((c) => c.accessType === "FREE").length;
  const single1000CouponsCount = coupons.filter(
    (c) => c.accessType === "SINGLE" && c.priceFcfa < 2000
  ).length;
  const single2000CouponsCount = coupons.filter(
    (c) => c.accessType === "SINGLE" && c.priceFcfa >= 2000
  ).length;
  const vipCouponsCount = coupons.filter((c) => c.accessType === "VIP").length;
  const filteredAdminCoupons = coupons.filter((c) => {
    if (couponFilter === "FREE") return c.accessType === "FREE";
    if (couponFilter === "SINGLE_1000")
      return c.accessType === "SINGLE" && c.priceFcfa < 2000;
    if (couponFilter === "SINGLE_2000")
      return c.accessType === "SINGLE" && c.priceFcfa >= 2000;
    if (couponFilter === "VIP") return c.accessType === "VIP";
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-7">
      {/* Header Back-office */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-vip-300">
            <ShieldCheck className="h-4 w-4" />
            Back-office Administrateur
          </span>
          <h1 className="font-display text-4xl font-extrabold uppercase text-white">
            Gestion LMG 27 Prono
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBroadcastModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-vip-300 to-vip-500 px-4 py-1.5 text-xs font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 transition"
          >
            <Megaphone className="h-3.5 w-3.5" />
            Envoyer à tous les VIP
          </button>
          <Link
            href="/chat-vip"
            className="inline-flex items-center gap-1.5 rounded-full border border-vip-400/40 bg-vip-400/15 px-4 py-1.5 text-xs font-bold text-vip-300 hover:bg-vip-400/25 transition"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Ouvrir le Chat VIP
          </Link>
          <Link
            href="/resultats"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-4 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
          >
            <Trophy className="h-3.5 w-3.5" />
            Publier une preuve sur Résultats
          </Link>
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider ${
              overview.saspayMode === "live"
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                : "border-vip-400/40 bg-vip-400/15 text-vip-300"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-current animate-pulse" />
            SasPay :{" "}
            {overview.saspayMode === "live"
              ? "Live (Production)"
              : overview.saspayMode === "sandbox"
                ? "Sandbox SasPay"
                : "Test Local"}
          </span>
        </div>
      </div>

      {/* Filtre de période KPIs (Hier / Aujourd'hui / Hebdomadaire / Mensuel / Tout) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-1">
          Période des stats :
        </span>
        {(
          [
            { key: "yesterday", label: "Hier" },
            { key: "today", label: "Aujourd'hui" },
            { key: "week", label: "Hebdomadaire" },
            { key: "month", label: "Mensuel" },
            { key: "all", label: "Tout" },
          ] as { key: PeriodKey; label: string }[]
        ).map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              period === p.key
                ? "bg-albiceleste-400 text-stadium-950"
                : "border border-white/10 bg-stadium-850 text-slate-300 hover:text-white"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stadium-card rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Banknote className="h-4 w-4 text-emerald-400" />
            Revenus SasPay
          </p>
          <p className="font-display text-3xl font-extrabold text-emerald-300">
            {formatFcfa(overview.kpis.totalRevenueFcfa)}
          </p>
          <p className="text-[11px] text-slate-400">
            {overview.kpis.paidTransactions} paiement(s) confirmé(s)
          </p>
        </div>

        <div className="stadium-card rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Ticket className="h-4 w-4 text-albiceleste-400" />
            Ventes Matchs Uniques
          </p>
          <p className="font-display text-3xl font-extrabold text-albiceleste-300">
            {overview.kpis.singleSalesCount}
          </p>
          <p className="text-[11px] text-slate-400">Forfaits 1 000 FCFA</p>
        </div>

        <div className="stadium-card rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Crown className="h-4 w-4 text-vip-400" />
            Abonnés VIP Actifs
          </p>
          <p className="font-display text-3xl font-extrabold text-vip-300">
            {overview.kpis.activeVipCount}
          </p>
          <p className="text-[11px] text-slate-400">
            +{overview.kpis.newUsersCount} inscrit(s) · {overview.kpis.totalUsers} membres au total
          </p>
        </div>

        <div className="stadium-card rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <UploadCloud className="h-4 w-4 text-sky-400" />
            Coupons publiés
          </p>
          <p className="font-display text-3xl font-extrabold text-white">
            {overview.kpis.couponsCount}
          </p>
          <p className="text-[11px] text-slate-400">
            {expiredCount > 0 ? `${expiredCount} expiré(s) retiré(s)` : "Tous actifs ou clôturés"}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
            feedback.type === "ok"
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
              : "border-rose-400/40 bg-rose-500/15 text-rose-200"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Navigation Onglets */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            key: "coupons",
            label: `Publier & Valider (${coupons.length})`,
            icon: Ticket,
            liveDot: false,
          },
          {
            key: "presence",
            label: `Présence VIP (${vipOnlineCount} en ligne)`,
            icon: Activity,
            liveDot: vipOnlineCount > 0,
          },
          {
            key: "payments",
            label: `Paiements & Membres (${overview.transactions.length})`,
            icon: Users,
            liveDot: false,
          },
          {
            key: "support",
            label: `Support (${openSupportCount})`,
            icon: Mail,
            liveDot: false,
          },
          {
            key: "settings",
            label: "Tarifs VIP & Paramètres",
            icon: Settings,
            liveDot: false,
          },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as TabKey)}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
              tab === t.key
                ? "bg-albiceleste-400 text-stadium-950 shadow-glow"
                : "border border-white/10 bg-stadium-850 text-slate-300 hover:text-white"
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
            {t.liveDot && (
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </button>
        ))}
      </div>

      {/* ONGLET PRÉSENCE VIP EN DIRECT + ENVOI GROUPÉ */}
      {tab === "presence" && (
        <div className="space-y-6">
          <AdminVipBroadcastPanel />
          <AdminVipPresencePanel onOnlineCountChange={setVipOnlineCount} />
        </div>
      )}

      {/* ONGLET PRINCIPAL : VUE 2 COLONNES (PUBLIER À GAUCHE + VALIDER À DROITE) */}
      {tab === "coupons" && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* COLONNE GAUCHE : PUBLIER UN COUPON */}
          <form
            onSubmit={handlePublishCoupon}
            className="lg:col-span-5 stadium-card rounded-3xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-extrabold uppercase text-white flex items-center gap-2">
              <UploadCloud className="h-5 w-5 text-albiceleste-400" />
              Publier un Coupon
            </h2>

            {/* Upload Capture */}
            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-albiceleste-400/35 bg-stadium-950/80 p-4 text-center cursor-pointer hover:border-albiceleste-400 transition min-h-[155px]">
              {filePreview ? (
                <div className="space-y-2 w-full">
                  <img
                    src={filePreview}
                    alt="Aperçu"
                    className="max-h-48 mx-auto rounded-xl object-contain border border-white/10"
                  />
                  <p className="text-[11px] text-albiceleste-300 font-semibold">
                    Clique pour changer la capture
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <ImageIcon className="mx-auto h-8 w-8 text-albiceleste-400" />
                  <p className="font-bold text-white text-xs">
                    Choisir la capture d&apos;écran du coupon *
                  </p>
                  <p className="text-[11px] text-slate-400">
                    PNG / JPG (10 Mo max)
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                  setFilePreview(f ? URL.createObjectURL(f) : null);
                }}
                className="hidden"
              />
            </label>

            {/* Accès rapide */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAccessType("VIP");
                  setPriceFcfa("0");
                }}
                className={`rounded-xl py-2 text-xs font-extrabold border transition ${
                  accessType === "VIP"
                    ? "bg-vip-400 text-stadium-950 border-vip-300"
                    : "bg-stadium-950 text-slate-300 border-white/10"
                }`}
              >
                VIP
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccessType("SINGLE");
                  setPriceFcfa("1000");
                }}
                className={`rounded-xl py-2 text-xs font-extrabold border transition ${
                  accessType === "SINGLE" && priceFcfa === "1000"
                    ? "bg-albiceleste-400 text-stadium-950 border-albiceleste-300"
                    : "bg-stadium-950 text-slate-300 border-white/10"
                }`}
              >
                1 000 F
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccessType("SINGLE");
                  setPriceFcfa("2000");
                }}
                className={`rounded-xl py-2 text-xs font-extrabold border transition ${
                  accessType === "SINGLE" && priceFcfa === "2000"
                    ? "bg-orange-400 text-stadium-950 border-orange-300"
                    : "bg-stadium-950 text-slate-300 border-white/10"
                }`}
              >
                2 000 F
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccessType("FREE");
                  setPriceFcfa("0");
                }}
                className={`rounded-xl py-2 text-xs font-extrabold border transition ${
                  accessType === "FREE"
                    ? "bg-emerald-500 text-stadium-950 border-emerald-400"
                    : "bg-stadium-950 text-slate-300 border-white/10"
                }`}
              >
                Gratuit
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Titre du coupon *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Combiné VIP 3 Matchs — Cote 3.25"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3.5 py-2 text-sm text-white focus:border-albiceleste-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Compétition
                </label>
                <input
                  value={competition}
                  onChange={(e) => setCompetition(e.target.value)}
                  placeholder="Premier League, CAN..."
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Niveau de risque
                </label>
                <select
                  value={riskLevel}
                  onChange={(e) => setRiskLevel(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                >
                  <option value="SAFE">Safe</option>
                  <option value="MEDIUM">Combiné</option>
                  <option value="HIGH_ODDS">Grosse Cote</option>
                  <option value="LIVE">Live</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Bookmaker
                </label>
                <select
                  value={bookmaker}
                  onChange={(e) => setBookmaker(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                >
                  <option value="1xBet">1xBet</option>
                  <option value="Betwinner">Betwinner</option>
                  <option value="Melbet">Melbet</option>
                  <option value="Linebet">Linebet</option>
                  <option value="Betclic">Betclic</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Code Coupon
                </label>
                <input
                  value={bookmakerCode}
                  onChange={(e) => setBookmakerCode(e.target.value)}
                  placeholder="Ex: EJYPH"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs font-mono uppercase text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Cote totale *
                </label>
                <input
                  required
                  value={odds}
                  onChange={(e) => setOdds(e.target.value)}
                  placeholder="Ex: 2.45"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs font-bold text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Mise conseillée (% BK)
                </label>
                <input
                  value={stakePercent}
                  onChange={(e) => setStakePercent(e.target.value)}
                  placeholder="3"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>

              {accessType === "SINGLE" && (
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold uppercase text-albiceleste-300 mb-1">
                    Prix Match Unique (FCFA)
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={priceFcfa}
                    onChange={(e) => setPriceFcfa(e.target.value)}
                    className="w-full rounded-xl border border-albiceleste-400/40 bg-stadium-950 px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
              )}

              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase text-albiceleste-300 mb-1">
                  Date &amp; heure du coup d&apos;envoi * (retrait auto dès le début)
                </label>
                <input
                  type="datetime-local"
                  required
                  value={kickoffAt}
                  onChange={(e) => setKickoffAt(e.target.value)}
                  className="w-full rounded-xl border border-albiceleste-400/40 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="col-span-2 rounded-2xl border border-white/10 bg-stadium-950/60 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold uppercase text-slate-300 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-vip-400" />
                    Publication programmée (optionnel)
                  </label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setPublishAt("")}
                      className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white"
                    >
                      Maintenant
                    </button>
                    <button
                      type="button"
                      onClick={() => setPublishAt(presetTomorrowAt(8))}
                      className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white"
                    >
                      Demain 08h
                    </button>
                  </div>
                </div>
                <input
                  type="datetime-local"
                  value={publishAt}
                  onChange={(e) => setPublishAt(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-stadium-900 px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase text-albiceleste-300 mb-1">
                  Matchs du ticket (1 match par ligne)
                </label>
                <textarea
                  rows={2}
                  value={matches}
                  onChange={(e) => setMatches(e.target.value)}
                  placeholder={"Ex:\nENPPI vs Banque nationale d'Égypte\nAl Nassr vs Al Wasl"}
                  className="w-full rounded-xl border border-albiceleste-400/35 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Note rapide (optionnel)
                </label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ex: Ticket validé avant le coup d'envoi..."
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>

              <input
                type="hidden"
                value={sport}
                onChange={(e) => setSport(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={publishing}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-albiceleste-400 to-albiceleste-600 py-3 text-sm font-extrabold text-white shadow-glow hover:from-albiceleste-300 hover:to-albiceleste-500 disabled:opacity-60 transition"
            >
              {publishing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Publication en cours...
                </>
              ) : (
                <>
                  <UploadCloud className="h-4 w-4" />
                  {publishAt
                    ? "Programmer ce coupon"
                    : "Publier ce coupon maintenant"}
                </>
              )}
            </button>
          </form>

          {/* COLONNE DROITE : VALIDER LES RÉSULTATS */}
          <div className="lg:col-span-7 stadium-card rounded-3xl overflow-hidden">
            <div className="space-y-3 border-b border-white/10 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                  Valider les résultats ({coupons.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  {expiredCount > 0 && (
                    <button
                      type="button"
                      onClick={requestDeleteExpired}
                      disabled={deleting}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 border border-amber-400/45 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/30 disabled:opacity-50 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Supprimer les expirés ({expiredCount})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={requestDeleteAll}
                    disabled={coupons.length === 0 || deleting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 border border-rose-400/60 px-4 py-2 text-xs font-extrabold text-white shadow-lg shadow-rose-600/25 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Supprimer tout ({coupons.length})
                  </button>
                </div>
              </div>

              {/* Filtres rapides par section (Gratuits, 1 000 F, 2 000 F, VIP) */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: "ALL", label: `Tous (${coupons.length})` },
                    { key: "FREE", label: `Gratuits (${freeCouponsCount})` },
                    {
                      key: "SINGLE_1000",
                      label: `1 000 F (${single1000CouponsCount})`,
                    },
                    {
                      key: "SINGLE_2000",
                      label: `2 000 F (${single2000CouponsCount})`,
                    },
                    { key: "VIP", label: `VIP (${vipCouponsCount})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setCouponFilter(f.key)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      couponFilter === f.key
                        ? "bg-albiceleste-400 text-stadium-950"
                        : "border border-white/10 bg-stadium-950/70 text-slate-300 hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredAdminCoupons.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-400">
                {coupons.length === 0
                  ? "Aucun coupon publié pour le moment. Utilisez le formulaire à gauche pour publier votre premier ticket."
                  : "Aucun coupon dans cette catégorie."}
              </p>
            ) : (
              <div className="divide-y divide-white/5 max-h-[820px] overflow-y-auto">
                {filteredAdminCoupons.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={c.hdImageUrl || c.previewImageUrl}
                        alt={c.title}
                        className="h-12 w-12 rounded-xl object-cover border border-white/15 shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <p className="font-bold text-sm text-white truncate">
                          {c.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="text-slate-400">
                            {c.bookmaker || "1xBet"}
                            {c.bookmakerCode ? ` · ${c.bookmakerCode}` : ""}
                          </span>
                          {c.kickoffAt && (
                            <span className="text-slate-400">
                              · {formatShortDateFr(c.kickoffAt)}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {c.accessType === "VIP" ? (
                            <span className="rounded bg-vip-400/20 px-2 py-0.5 text-[10px] font-extrabold text-vip-300">
                              VIP
                            </span>
                          ) : c.accessType === "FREE" ? (
                            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
                              GRATUIT
                            </span>
                          ) : (
                            <span className="rounded bg-albiceleste-500/20 px-2 py-0.5 text-[10px] font-extrabold text-albiceleste-300">
                              {formatFcfa(c.priceFcfa)}
                            </span>
                          )}

                          {c.isScheduled && (
                            <span className="rounded bg-purple-500/20 border border-purple-400/35 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                              Programmé
                            </span>
                          )}

                          {c.status === "WON" ? (
                            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                              Validé ✓
                            </span>
                          ) : c.status === "LOST" ? (
                            <span className="rounded bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                              Perdu
                            </span>
                          ) : c.isExpired ? (
                            <span className="rounded bg-amber-500/20 border border-amber-400/35 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                              MATCH COMMENCÉ (RETIRÉ)
                            </span>
                          ) : (
                            <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                              En cours
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-display text-2xl font-extrabold text-albiceleste-300">
                        {c.odds}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          title="Marquer Gagné"
                          onClick={() => updateCouponStatus(c.id, "WON")}
                          className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 p-2 text-emerald-300 hover:bg-emerald-500/30"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          title="Marquer Perdu"
                          onClick={() => updateCouponStatus(c.id, "LOST")}
                          className="rounded-lg border border-rose-400/35 bg-rose-500/15 p-2 text-rose-300 hover:bg-rose-500/30"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                        <button
                          title="Modifier ce coupon"
                          onClick={() => openEditModal(c)}
                          className="rounded-lg border border-albiceleste-400/35 bg-albiceleste-500/15 p-2 text-albiceleste-300 hover:bg-albiceleste-500/30"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Supprimer"
                          onClick={() => requestDeleteCoupon(c)}
                          className="rounded-lg border border-white/15 bg-white/5 p-2 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ONGLET PAIEMENTS & MEMBRES */}
      {tab === "payments" && (
        <div className="space-y-8">
          <div className="stadium-card rounded-3xl overflow-hidden">
            <div className="border-b border-white/10 px-6 py-4">
              <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                Transactions SasPay récentes
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-stadium-950/70 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Réf</th>
                    <th className="px-5 py-3">Client</th>
                    <th className="px-5 py-3">Offre</th>
                    <th className="px-5 py-3">Opérateur</th>
                    <th className="px-5 py-3">Montant</th>
                    <th className="px-5 py-3">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {overview.transactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400">
                        Aucune transaction SasPay pour le moment.
                      </td>
                    </tr>
                  ) : (
                    overview.transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="px-5 py-3 font-mono text-xs text-slate-300">
                          {tx.reference}
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-white">
                            {tx.user.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {tx.user.email}
                          </p>
                        </td>
                        <td className="px-5 py-3 text-slate-200">
                          {tx.type === "VIP"
                            ? tx.vipPlan?.name || "VIP"
                            : tx.coupon?.title || "Match Unique"}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-300">
                          {tx.operator} · {tx.phoneNumber}
                        </td>
                        <td className="px-5 py-3 font-bold text-albiceleste-300">
                          {formatFcfa(tx.amountFcfa)}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              tx.status === "PAID"
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-amber-500/15 text-amber-300"
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="stadium-card rounded-3xl overflow-hidden">
            <div className="border-b border-white/10 px-6 py-4">
              <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                Membres &amp; Activation VIP Manuelle
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-stadium-950/70 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Membre</th>
                    <th className="px-5 py-3">Statut VIP</th>
                    <th className="px-5 py-3 text-right">
                      Activer / Prolonger manuellement
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {overview.users.map((u) => {
                    const active =
                      u.vipExpiresAt &&
                      new Date(u.vipExpiresAt).getTime() > Date.now();
                    return (
                      <tr key={u.id}>
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-white">
                            {u.name}{" "}
                            {u.role === "ADMIN" && (
                              <span className="text-[10px] rounded bg-vip-400/20 text-vip-300 px-1.5 py-0.5 ml-1">
                                ADMIN
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-400">
                            {u.email} {u.phone ? `· ${u.phone}` : ""}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          {u.role === "ADMIN" ? (
                            <span className="text-albiceleste-300 font-bold">
                              Administrateur
                            </span>
                          ) : active ? (
                            <span className="text-vip-300 font-bold">
                              VIP jusqu&apos;au {formatDateFr(u.vipExpiresAt)}
                            </span>
                          ) : (
                            <span className="text-slate-400">Non VIP</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          {u.role === "ADMIN" ? (
                            <div className="text-right text-xs text-slate-500">
                              Accès gestion
                            </div>
                          ) : (
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <button
                                onClick={() => grantVipDays(u.id, 7)}
                                className="rounded-lg bg-vip-400/15 border border-vip-400/35 px-2.5 py-1 text-xs font-bold text-vip-300 hover:bg-vip-400/25"
                              >
                                +1 Sem
                              </button>
                              <button
                                onClick={() => grantVipDays(u.id, 14)}
                                className="rounded-lg bg-vip-400/15 border border-vip-400/35 px-2.5 py-1 text-xs font-bold text-vip-300 hover:bg-vip-400/25"
                              >
                                +2 Sem
                              </button>
                              <button
                                onClick={() => grantVipDays(u.id, 30)}
                                className="rounded-lg bg-vip-400/15 border border-vip-400/35 px-2.5 py-1 text-xs font-bold text-vip-300 hover:bg-vip-400/25"
                              >
                                +1 Mois
                              </button>
                              {active && (
                                <button
                                  onClick={() => grantVipDays(u.id, 0)}
                                  className="rounded-lg bg-rose-500/15 border border-rose-400/35 px-2.5 py-1 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
                                >
                                  Révoquer
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ONGLET SUPPORT */}
      {tab === "support" && (
        <div className="stadium-card rounded-3xl overflow-hidden">
          <div className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-extrabold uppercase text-white">
              Messages du Support Email ({supportMessages.length})
            </h2>
          </div>
          {supportMessages.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">
              Aucun message client pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-white/5">
              {supportMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-white/[0.02]"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          msg.status === "OPEN"
                            ? "bg-vip-400/20 text-vip-300 border border-vip-400/35"
                            : "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                        }`}
                      >
                        {msg.status === "OPEN" ? "Nouveau" : "Traité ✓"}
                      </span>
                      <span className="font-bold text-white text-sm">
                        {msg.subject}
                      </span>
                      <span className="text-xs text-slate-400">
                        · {formatDateFr(msg.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-albiceleste-300 font-semibold">
                      De : {msg.email}
                    </p>
                    <p className="text-sm text-slate-300 whitespace-pre-wrap">
                      {msg.message}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={`mailto:${msg.email}?subject=${encodeURIComponent(
                        `Re: ${msg.subject} — LMG 27 Prono`
                      )}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-albiceleste-500/20 border border-albiceleste-400/35 px-3 py-1.5 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-500/30"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Répondre
                    </a>
                    <button
                      onClick={() =>
                        toggleSupportStatus(
                          msg.id,
                          msg.status === "OPEN" ? "RESOLVED" : "OPEN"
                        )
                      }
                      className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      {msg.status === "OPEN" ? "Marquer traité" : "Rouvrir"}
                    </button>
                    <button
                      onClick={() => deleteSupportMsg(msg.id)}
                      title="Supprimer"
                      className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ONGLET TARIFS VIP & PARAMÈTRES */}
      {tab === "settings" && (
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="stadium-card rounded-3xl p-6 space-y-5">
            <h2 className="font-display text-2xl font-extrabold uppercase text-white">
              Tarifs Abonnements VIP (FCFA)
            </h2>
            <div className="space-y-4">
              {plans.map((p, idx) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-white/10 bg-stadium-950/80 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{p.name}</span>
                    <span className="text-xs text-albiceleste-300">
                      {p.durationDays} jours
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] uppercase text-slate-400 mb-1">
                        Prix (FCFA)
                      </label>
                      <input
                        type="number"
                        value={p.priceFcfa}
                        onChange={(e) => {
                          const next = [...plans];
                          next[idx] = {
                            ...next[idx],
                            priceFcfa: Number(e.target.value),
                          };
                          setPlans(next);
                        }}
                        className="w-full rounded-xl border border-white/15 bg-stadium-900 px-3 py-2 text-sm font-bold text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase text-slate-400 mb-1">
                        Mention économie
                      </label>
                      <input
                        value={p.savingsText || ""}
                        onChange={(e) => {
                          const next = [...plans];
                          next[idx] = {
                            ...next[idx],
                            savingsText: e.target.value,
                          };
                          setPlans(next);
                        }}
                        className="w-full rounded-xl border border-white/15 bg-stadium-900 px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => savePlan(plans[idx])}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-albiceleste-500/20 border border-albiceleste-400/35 px-3.5 py-2 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-500/30"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Enregistrer {p.name}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {settings && (
            <form
              onSubmit={saveSettings}
              className="stadium-card rounded-3xl p-6 space-y-4"
            >
              <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                Compteurs Page d&apos;Accueil
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                    Taux de réussite affiché
                  </label>
                  <input
                    value={settings.winRateLabel}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        winRateLabel: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                    Taille communauté affichée
                  </label>
                  <input
                    value={settings.communityCount}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        communityCount: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-albiceleste-500 py-3 text-sm font-extrabold text-stadium-950 hover:bg-albiceleste-400 transition"
              >
                <Save className="h-4 w-4" />
                Enregistrer les paramètres
              </button>
            </form>
          )}

          {/* Sécurité Admin */}
          <form
            onSubmit={handleChangePassword}
            className="stadium-card rounded-3xl p-6 space-y-4 lg:col-span-2"
          >
            <h2 className="font-display text-2xl font-extrabold uppercase text-white">
              Sécurité du compte Admin
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Nouvel email Admin (optionnel)
                </label>
                <input
                  type="email"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="Laisser vide pour garder l'actuel"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Mot de passe actuel *
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Nouveau mot de passe (8 car. min.) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingSecurity}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-vip-400 px-6 py-3 text-sm font-extrabold text-stadium-950 hover:bg-vip-300 disabled:opacity-60 transition"
            >
              <ShieldCheck className="h-4 w-4" />
              {savingSecurity
                ? "Mise à jour..."
                : "Mettre à jour mes identifiants Admin"}
            </button>
          </form>
        </div>
      )}

      {/* MODALE D'ENVOI GROUPÉ À TOUS LES ABONNÉS VIP */}
      {broadcastModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stadium-950/90 backdrop-blur-md p-4"
          onClick={() => setBroadcastModalOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setBroadcastModalOpen(false)}
              aria-label="Fermer"
              className="absolute top-4 right-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-stadium-950/80 text-white hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
            <AdminVipBroadcastPanel />
          </div>
        </div>
      )}

      {/* MODALE D'ÉDITION RAPIDE D'UN COUPON */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stadium-950/90 backdrop-blur-md p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-albiceleste-400/35 bg-stadium-900 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-2xl font-extrabold uppercase text-white">
                Modifier le coupon
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Titre
                </label>
                <input
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Compétition
                </label>
                <input
                  value={editCompetition}
                  onChange={(e) => setEditCompetition(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Accès
                </label>
                <select
                  value={editAccessType}
                  onChange={(e) =>
                    setEditAccessType(e.target.value as "VIP" | "SINGLE" | "FREE")
                  }
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                >
                  <option value="VIP">VIP</option>
                  <option value="SINGLE">Match Unique</option>
                  <option value="FREE">Gratuit</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Cote totale
                </label>
                <input
                  required
                  value={editOdds}
                  onChange={(e) => setEditOdds(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs font-bold text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Risque
                </label>
                <select
                  value={editRiskLevel}
                  onChange={(e) => setEditRiskLevel(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                >
                  <option value="SAFE">Safe</option>
                  <option value="MEDIUM">Combiné</option>
                  <option value="HIGH_ODDS">Grosse Cote</option>
                  <option value="LIVE">Live</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Bookmaker
                </label>
                <input
                  value={editBookmaker}
                  onChange={(e) => setEditBookmaker(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Code Coupon
                </label>
                <input
                  value={editBookmakerCode}
                  onChange={(e) => setEditBookmakerCode(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs font-mono uppercase text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Mise (% BK)
                </label>
                <input
                  value={editStakePercent}
                  onChange={(e) => setEditStakePercent(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>

              {editAccessType === "SINGLE" && (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-albiceleste-300 mb-1">
                    Prix (FCFA)
                  </label>
                  <input
                    type="number"
                    value={editPriceFcfa}
                    onChange={(e) => setEditPriceFcfa(e.target.value)}
                    className="w-full rounded-xl border border-albiceleste-400/40 bg-stadium-950 px-3 py-2 text-xs font-bold text-white"
                  />
                </div>
              )}

              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase text-albiceleste-300 mb-1">
                  Date &amp; heure du coup d&apos;envoi
                </label>
                <input
                  type="datetime-local"
                  value={editKickoffAt}
                  onChange={(e) => setEditKickoffAt(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase text-albiceleste-300 mb-1">
                  Matchs du ticket (1 match par ligne)
                </label>
                <textarea
                  rows={3}
                  value={editMatches}
                  onChange={(e) => setEditMatches(e.target.value)}
                  placeholder={"ENPPI vs Banque nationale d'Égypte\nAl Nassr vs Al Wasl"}
                  className="w-full rounded-xl border border-albiceleste-400/35 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                  Note
                </label>
                <textarea
                  rows={2}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingEdit}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-albiceleste-400 py-3 text-sm font-extrabold text-stadium-950 hover:bg-albiceleste-300 disabled:opacity-60 transition"
            >
              {savingEdit ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Enregistrer les modifications
            </button>
          </form>
        </div>
      )}
      {/* MODALE DE CONFIRMATION DE SUPPRESSION (sans window.confirm) */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stadium-950/90 backdrop-blur-md p-4"
          onClick={() => !deleting && setConfirmAction(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-rose-400/40 bg-stadium-900 p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-300">
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-2xl font-extrabold uppercase text-white leading-tight">
                    {confirmAction.kind === "all"
                      ? "Supprimer tous les coupons ?"
                      : confirmAction.kind === "expired"
                        ? "Supprimer les coupons expirés ?"
                        : "Supprimer ce coupon ?"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Action définitive et immédiate
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmAction(null)}
                className="rounded-xl border border-white/15 bg-white/5 p-2 text-slate-300 hover:bg-white/10 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">
              {confirmAction.kind === "all" ? (
                <>
                  Vous êtes sur le point de supprimer définitivement{" "}
                  <strong className="text-rose-300">
                    les {confirmAction.count} coupon(s)
                  </strong>{" "}
                  ainsi que leurs captures d&apos;écran.
                </>
              ) : confirmAction.kind === "expired" ? (
                <>
                  Vous êtes sur le point de supprimer{" "}
                  <strong className="text-amber-300">
                    {confirmAction.count} coupon(s) expiré(s)
                  </strong>{" "}
                  dont le match a déjà débuté.
                </>
              ) : (
                <>
                  Confirmez-vous la suppression définitive du coupon{" "}
                  <strong className="text-white">« {confirmAction.title} »</strong>{" "}
                  et de sa capture ?
                </>
              )}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmAction(null)}
                className="rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-slate-200 hover:bg-white/10 disabled:opacity-50 transition"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={executeConfirmedDelete}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3 text-sm font-extrabold text-white shadow-lg shadow-rose-600/30 hover:bg-rose-500 disabled:opacity-60 transition"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Oui, supprimer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

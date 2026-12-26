"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  UploadCloud,
  Ticket,
  Users,
  Settings,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Crown,
  Banknote,
  Save,
  Image as ImageIcon,
  Mail,
} from "lucide-react";
import { formatDateFr, formatFcfa } from "@/lib/plans";
import type { CouponDTO } from "@/components/CouponCard";
import type { PublicSiteSettings } from "@/lib/settings";

type TabKey = "publish" | "coupons" | "payments" | "support" | "settings";

interface SupportRow {
  id: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

interface OverviewData {
  saspayMode: string;
  kpis: {
    totalRevenueFcfa: number;
    paidTransactions: number;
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

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("publish");
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [coupons, setCoupons] = useState<(CouponDTO & { isExpired?: boolean })[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [settings, setSettings] = useState<PublicSiteSettings | null>(null);
  const [supportMessages, setSupportMessages] = useState<SupportRow[]>([]);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  // Formulaire publication coupon
  const [title, setTitle] = useState("");
  const [sport, setSport] = useState("Football");
  const [competition, setCompetition] = useState("Ligue des Champions");
  const [odds, setOdds] = useState("");
  const [confidence, setConfidence] = useState("88");
  const [accessType, setAccessType] = useState<"VIP" | "SINGLE" | "FREE">("VIP");
  const [priceFcfa, setPriceFcfa] = useState("1000");
  const [bookmakerCode, setBookmakerCode] = useState("");
  const [kickoffAt, setKickoffAt] = useState("");
  const [note, setNote] = useState("");
  const [isFeatured, setIsFeatured] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  // Sécurité Admin (changement email / mot de passe)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [savingSecurity, setSavingSecurity] = useState(false);

  const loadAll = useCallback(async () => {
    const ovRes = await fetch("/api/admin/overview");
    if (ovRes.status === 401 || ovRes.status === 403) {
      router.push("/connexion?redirect=/admin");
      return;
    }

    const [ovData, cRes, pRes, sRes, supRes] = await Promise.all([
      ovRes.json(),
      fetch("/api/coupons?includeExpired=true"),
      fetch("/api/plans"),
      fetch("/api/settings"),
      fetch("/api/support"),
    ]);

    setOverview(ovData);
    setCoupons((await cRes.json()).coupons || []);
    setPlans((await pRes.json()).plans || []);
    setSettings((await sRes.json()).settings || null);
    if (supRes.ok) {
      setSupportMessages((await supRes.json()).messages || []);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function notify(type: "ok" | "err", msg: string) {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 4500);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] || null;
    setFile(f);
    if (f) {
      setFilePreview(URL.createObjectURL(f));
    } else {
      setFilePreview(null);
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
      fd.append("confidence", confidence);
      fd.append("accessType", accessType);
      fd.append("priceFcfa", accessType === "SINGLE" ? priceFcfa : "0");
      fd.append("bookmakerCode", bookmakerCode);
      fd.append("kickoffAt", kickoffAt);
      fd.append("note", note);
      fd.append("isFeatured", String(isFeatured));

      const res = await fetch("/api/coupons", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Erreur lors de la publication.");
      } else {
        notify(
          "ok",
          "Coupon publié ! La capture floutée a été générée automatiquement côté serveur."
        );
        setTitle("");
        setOdds("");
        setBookmakerCode("");
        setNote("");
        setFile(null);
        setFilePreview(null);
        await loadAll();
        setTab("coupons");
      }
    } catch {
      notify("err", "Erreur réseau.");
    } finally {
      setPublishing(false);
    }
  }

  async function updateCouponStatus(id: string, status: "PENDING" | "WON" | "LOST") {
    const res = await fetch(`/api/coupons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify("ok", `Statut mis à jour (${status}).`);
      await loadAll();
    }
  }

  async function deleteCoupon(id: string) {
    if (!confirm("Supprimer définitivement ce coupon et sa capture d'écran ?")) {
      return;
    }
    const res = await fetch(`/api/coupons/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("ok", "Coupon supprimé.");
      await loadAll();
    }
  }

  async function deleteExpiredCoupons() {
    if (
      !confirm(
        "Supprimer définitivement tous les coupons en cours dont le match a déjà commencé ?"
      )
    ) {
      return;
    }
    const res = await fetch("/api/coupons/expired", { method: "DELETE" });
    if (res.ok) {
      const d = await res.json();
      notify("ok", `${d.deletedCount || 0} coupon(s) expiré(s) supprimé(s).`);
      await loadAll();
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
        days > 0
          ? `VIP prolongé de +${days} jours.`
          : "Statut VIP révoqué pour ce membre."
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
      notify("ok", status === "RESOLVED" ? "Demande marquée traitée." : "Demande rouverte.");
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

  if (loading || !overview) {
    return (
      <div className="py-24 flex flex-col items-center gap-3 text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin text-vip-400" />
        Chargement de l&apos;administration LMG 27...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-vip-300">
            <ShieldCheck className="h-4 w-4" />
            Administration LMG 27 Prono
          </span>
          <h1 className="font-display text-4xl font-extrabold uppercase text-white">
            Tableau de Bord &amp; Publication
          </h1>
        </div>
        <span
          className={`inline-flex items-center gap-2 self-start rounded-full border px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider ${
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

      {/* KPIs */}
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
            <Crown className="h-4 w-4 text-vip-400" />
            Abonnés VIP Actifs
          </p>
          <p className="font-display text-3xl font-extrabold text-vip-300">
            {overview.kpis.activeVipCount}
          </p>
          <p className="text-[11px] text-slate-400">
            Sur {overview.kpis.totalUsers} compte(s) inscrit(s)
          </p>
        </div>

        <div className="stadium-card rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Ticket className="h-4 w-4 text-albiceleste-400" />
            Coupons Publiés
          </p>
          <p className="font-display text-3xl font-extrabold text-white">
            {overview.kpis.couponsCount}
          </p>
          <p className="text-[11px] text-slate-400">
            Floutage serveur actif
          </p>
        </div>

        <div className="stadium-card rounded-2xl p-5 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Users className="h-4 w-4 text-sky-400" />
            Membres Inscrits
          </p>
          <p className="font-display text-3xl font-extrabold text-albiceleste-300">
            {overview.kpis.totalUsers}
          </p>
          <p className="text-[11px] text-slate-400">Base email + mobile</p>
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
          { key: "publish", label: "Publier un Coupon", icon: UploadCloud },
          {
            key: "coupons",
            label: `Coupons (${coupons.length})`,
            icon: Ticket,
          },
          {
            key: "payments",
            label: `Paiements & Membres (${overview.transactions.length})`,
            icon: Users,
          },
          {
            key: "support",
            label: `Support (${supportMessages.filter((m) => m.status === "OPEN").length})`,
            icon: Mail,
          },
          { key: "settings", label: "Tarifs VIP & Paramètres", icon: Settings },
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
          </button>
        ))}
      </div>

      {/* ONGLET 1 : PUBLIER UN COUPON PAR CAPTURE D'ÉCRAN */}
      {tab === "publish" && (
        <form
          onSubmit={handlePublishCoupon}
          className="stadium-card rounded-3xl p-6 sm:p-8 grid gap-8 lg:grid-cols-12"
        >
          {/* Upload capture */}
          <div className="lg:col-span-5 space-y-3">
            <label className="block text-xs font-bold uppercase tracking-widest text-albiceleste-300">
              1. Capture d&apos;écran du coupon (PNG / JPG)
            </label>
            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-albiceleste-400/35 bg-stadium-950/80 p-6 text-center cursor-pointer hover:border-albiceleste-400 transition min-h-[300px]">
              {filePreview ? (
                <div className="space-y-3 w-full">
                  <img
                    src={filePreview}
                    alt="Aperçu"
                    className="max-h-72 mx-auto rounded-xl object-contain border border-white/10"
                  />
                  <p className="text-xs text-albiceleste-300 font-semibold">
                    Clique pour changer la capture
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <ImageIcon className="mx-auto h-10 w-10 text-albiceleste-400" />
                  <p className="font-bold text-white text-sm">
                    Choisir une capture d&apos;écran
                  </p>
                  <p className="text-xs text-slate-400">
                    Depuis ta galerie téléphone ou ton ordinateur (10 Mo max).
                    L&apos;aperçu flouté est créé automatiquement côté serveur.
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Infos coupon */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-widest text-albiceleste-300">
                2. Type d&apos;accès &amp; Tarif
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAccessType("VIP");
                    setPriceFcfa("0");
                  }}
                  className={`rounded-xl py-2.5 text-xs font-extrabold border transition ${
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
                  className={`rounded-xl py-2.5 text-xs font-extrabold border transition ${
                    accessType === "SINGLE"
                      ? "bg-albiceleste-400 text-stadium-950 border-albiceleste-300"
                      : "bg-stadium-950 text-slate-300 border-white/10"
                  }`}
                >
                  Match · 1 000 F
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccessType("FREE");
                    setPriceFcfa("0");
                  }}
                  className={`rounded-xl py-2.5 text-xs font-extrabold border transition ${
                    accessType === "FREE"
                      ? "bg-emerald-500 text-stadium-950 border-emerald-400"
                      : "bg-stadium-950 text-slate-300 border-white/10"
                  }`}
                >
                  Gratuit
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Titre du coupon *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Combiné VIP Ligue des Champions — Safe"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white focus:border-albiceleste-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Sport
                </label>
                <input
                  value={sport}
                  onChange={(e) => setSport(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white focus:border-albiceleste-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Compétition / Ligue
                </label>
                <input
                  value={competition}
                  onChange={(e) => setCompetition(e.target.value)}
                  placeholder="Ex: Premier League, CAN, NBA..."
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white focus:border-albiceleste-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Cote totale *
                </label>
                <input
                  required
                  value={odds}
                  onChange={(e) => setOdds(e.target.value)}
                  placeholder="Ex: 3.45"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white focus:border-albiceleste-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Indice de confiance (%)
                </label>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={confidence}
                  onChange={(e) => setConfidence(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white focus:border-albiceleste-400 focus:outline-none"
                />
              </div>

              {accessType === "SINGLE" && (
                <div>
                  <label className="block text-xs font-bold uppercase text-albiceleste-300 mb-1">
                    Prix Match Unique (FCFA)
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={priceFcfa}
                    onChange={(e) => setPriceFcfa(e.target.value)}
                    className="w-full rounded-xl border border-albiceleste-400/40 bg-stadium-950 px-4 py-2.5 text-sm font-bold text-white focus:border-albiceleste-400 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Code Coupon Bookmaker (masqué avant achat)
                </label>
                <input
                  value={bookmakerCode}
                  onChange={(e) => setBookmakerCode(e.target.value)}
                  placeholder="Ex: 1X-8K92P (optionnel)"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white focus:border-albiceleste-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-albiceleste-300 mb-1">
                  Heure du coup d&apos;envoi * (disparition auto)
                </label>
                <input
                  type="datetime-local"
                  required
                  value={kickoffAt}
                  onChange={(e) => setKickoffAt(e.target.value)}
                  className="w-full rounded-xl border border-albiceleste-400/40 bg-stadium-950 px-4 py-2.5 text-sm text-white focus:border-albiceleste-400 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Dès cette heure, le coupon est retiré automatiquement de la vente.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Note / Conseil de mise
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ex: Mise conseillée 5% de bankroll. Matchs analysés en détail."
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white focus:border-albiceleste-400 focus:outline-none"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="rounded border-white/20"
              />
              Mettre ce coupon en avant sur la page d&apos;accueil
            </label>

            <button
              type="submit"
              disabled={publishing}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-albiceleste-400 to-albiceleste-600 py-3.5 text-sm font-extrabold text-white shadow-glow hover:from-albiceleste-300 hover:to-albiceleste-500 disabled:opacity-60 transition"
            >
              {publishing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Floutage &amp; publication en cours...
                </>
              ) : (
                <>
                  <UploadCloud className="h-5 w-5" />
                  Publier le Coupon maintenant
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ONGLET 2 : LISTE & GESTION DES COUPONS */}
      {tab === "coupons" && (
        <div className="stadium-card rounded-3xl overflow-hidden">
          {coupons.some((c) => c.isExpired) && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-400/25 bg-amber-500/10 px-5 py-3">
              <p className="text-xs font-semibold text-amber-200">
                {coupons.filter((c) => c.isExpired).length} coupon(s) ont atteint l&apos;heure du coup d&apos;envoi et ont été automatiquement retirés du site public. Vous pouvez les marquer Validé/Perdu ou les supprimer.
              </p>
              <button
                onClick={deleteExpiredCoupons}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/20 border border-rose-400/40 px-3.5 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/30 transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Supprimer les expirés
              </button>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-stadium-950/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Coupon</th>
                  <th className="px-5 py-3.5">Accès</th>
                  <th className="px-5 py-3.5">Cote</th>
                  <th className="px-5 py-3.5">Statut</th>
                  <th className="px-5 py-3.5 text-right">Actions rapides</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={c.hdImageUrl || c.previewImageUrl}
                          alt={c.title}
                          className="h-12 w-12 rounded-xl object-cover border border-white/15 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-white">{c.title}</p>
                          <p className="text-xs text-slate-400">
                            {c.competition} · {formatDateFr(c.createdAt)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {c.accessType === "VIP" ? (
                        <span className="rounded-full bg-vip-400/20 px-2.5 py-0.5 text-xs font-bold text-vip-300">
                          VIP
                        </span>
                      ) : c.accessType === "FREE" ? (
                        <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                          Gratuit
                        </span>
                      ) : (
                        <span className="rounded-full bg-albiceleste-500/20 px-2.5 py-0.5 text-xs font-bold text-albiceleste-300">
                          {formatFcfa(c.priceFcfa)}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-display text-xl font-extrabold text-albiceleste-300">
                      {c.odds}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          c.status === "WON"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : c.status === "LOST"
                              ? "bg-rose-500/15 text-rose-300"
                              : c.isExpired
                                ? "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                                : "bg-sky-500/15 text-sky-300"
                        }`}
                      >
                        {c.status === "WON"
                          ? "Validé ✓"
                          : c.status === "LOST"
                            ? "Perdu"
                            : c.isExpired
                              ? "Match commencé (retiré)"
                              : "En cours"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          title="Marquer Validé"
                          onClick={() => updateCouponStatus(c.id, "WON")}
                          className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-2 text-emerald-300 hover:bg-emerald-500/25"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          title="Marquer En cours"
                          onClick={() => updateCouponStatus(c.id, "PENDING")}
                          className="rounded-lg border border-sky-400/30 bg-sky-500/10 p-2 text-sky-300 hover:bg-sky-500/25"
                        >
                          <Clock className="h-4 w-4" />
                        </button>
                        <button
                          title="Marquer Perdu"
                          onClick={() => updateCouponStatus(c.id, "LOST")}
                          className="rounded-lg border border-amber-400/30 bg-amber-500/10 p-2 text-amber-300 hover:bg-amber-500/25"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                        <button
                          title="Supprimer"
                          onClick={() => deleteCoupon(c.id)}
                          className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/25"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ONGLET 3 : PAIEMENTS SASPAY & MEMBRES */}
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

          {/* Membres & attribution VIP manuelle */}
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
                      href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject} — LMG 27 Prono`)}`}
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

      {/* ONGLET 4 : TARIFS VIP & PARAMÈTRES */}
      {tab === "settings" && (
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Tarifs VIP */}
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

          {/* Paramètres du site */}
          {settings && (
            <form
              onSubmit={saveSettings}
              className="stadium-card rounded-3xl p-6 space-y-4"
            >
              <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                Paramètres du Site
              </h2>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Bandeau d&apos;annonce en haut du site
                </label>
                <input
                  value={settings.announcementBar}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcementBar: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-4 py-2.5 text-sm text-white"
                />
              </div>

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

          {/* Sécurité : Changer mot de passe / email Admin */}
          <form
            onSubmit={handleChangePassword}
            className="stadium-card rounded-3xl p-6 space-y-4 lg:col-span-2"
          >
            <h2 className="font-display text-2xl font-extrabold uppercase text-white">
              Sécurité du compte Admin
            </h2>
            <p className="text-xs text-slate-400">
              Changez votre mot de passe par défaut avant de partager le site à votre communauté.
            </p>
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
    </div>
  );
}

"use client";

import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import {
  Trophy,
  UploadCloud,
  Trash2,
  Maximize2,
  X,
  Loader2,
  Calendar,
  Image as ImageIcon,
  Pause,
  Play,
} from "lucide-react";

export interface ResultProofDTO {
  id: string;
  title: string;
  category: string; // "VIP" | "SINGLE" | "FREE"
  odds: string;
  dateLabel: string;
  imageUrl: string;
}

export function ResultProofsClient({
  initialProofs,
  isAdmin,
}: {
  initialProofs: ResultProofDTO[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [proofs, setProofs] = useState<ResultProofDTO[]>(initialProofs);
  const [zoomed, setZoomed] = useState<ResultProofDTO | null>(null);
  const [paused, setPaused] = useState(false);

  // Formulaire Admin
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"VIP" | "SINGLE" | "FREE">("VIP");
  const [odds, setOdds] = useState("");
  const [dateLabel, setDateLabel] = useState("Aujourd'hui");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setMsg({ type: "err", text: "Sélectionnez la capture du ticket gagné." });
      return;
    }

    setSubmitting(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("screenshot", file);
      fd.append("title", title);
      fd.append("category", category);
      fd.append("odds", odds);
      fd.append("dateLabel", dateLabel);

      const res = await fetch("/api/result-proofs", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "Erreur d'envoi." });
      } else {
        setProofs((prev) => [data.proof, ...prev]);
        setTitle("");
        setOdds("");
        setFile(null);
        setPreview(null);
        setMsg({ type: "ok", text: "Capture de résultat publiée publiquement !" });
        router.refresh();
      }
    } catch {
      setMsg({ type: "err", text: "Erreur réseau." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Supprimer cette capture de résultat ?")) return;
    const res = await fetch(`/api/result-proofs?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProofs((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white flex items-center gap-2.5">
            <Trophy className="h-6 w-6 text-vip-400" />
            Preuves &amp; Captures des Résultats ({proofs.length})
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Défilement automatique en continu · Survolez pour mettre en pause ou cliquez pour agrandir.
          </p>
        </div>

        {proofs.length > 0 && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-full border border-albiceleste-400/30 bg-albiceleste-500/10 px-3.5 py-1.5 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-500/20 transition"
          >
            {paused ? (
              <>
                <Play className="h-3.5 w-3.5" />
                Reprendre le défilement
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            )}
          </button>
        )}
      </div>

      {/* Formulaire direct réservé à l'Admin */}
      {isAdmin && (
        <form
          onSubmit={handlePublish}
          className="stadium-card-vip rounded-3xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-2xl font-extrabold uppercase text-white">
              Publier une capture de résultat (visible par tous)
            </h3>
            <span className="rounded-full bg-vip-400/20 border border-vip-400/40 px-3 py-1 text-[11px] font-extrabold uppercase text-vip-300">
              Mode Admin
            </span>
          </div>

          {msg && (
            <div
              className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                msg.type === "ok"
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                  : "border-rose-400/40 bg-rose-500/15 text-rose-200"
              }`}
            >
              {msg.text}
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-12">
            <label className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-vip-400/40 bg-stadium-950/80 p-4 text-center cursor-pointer hover:border-vip-300 transition min-h-[160px]">
              {preview ? (
                <img
                  src={preview}
                  alt="Aperçu"
                  className="max-h-40 rounded-xl object-contain"
                />
              ) : (
                <div className="space-y-1.5">
                  <ImageIcon className="mx-auto h-7 w-7 text-vip-300" />
                  <p className="text-xs font-bold text-white">
                    Cliquez pour choisir la capture du ticket GAGNÉ
                  </p>
                  <p className="text-[11px] text-slate-400">
                    S&apos;affichera publiquement dans Résultats
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                  setPreview(f ? URL.createObjectURL(f) : null);
                }}
              />
            </label>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Titre du résultat *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Combiné VIP Validé — 26 Déc"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3.5 py-2.5 text-sm text-white focus:border-vip-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Catégorie
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as "VIP" | "SINGLE" | "FREE")
                  }
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="VIP">VIP</option>
                  <option value="SINGLE">Match Unique (1 000 F)</option>
                  <option value="FREE">Gratuit</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Cote validée *
                </label>
                <input
                  required
                  value={odds}
                  onChange={(e) => setOdds(e.target.value)}
                  placeholder="Ex: 3.15"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Date
                </label>
                <input
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  placeholder="Ex: Aujourd'hui ou 25 Décembre"
                  className="w-full rounded-xl border border-white/15 bg-stadium-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-emerald-500 py-3 text-sm font-extrabold text-stadium-950 hover:brightness-105 disabled:opacity-60 transition"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UploadCloud className="h-4 w-4" />
                  )}
                  Publier cette capture de résultat
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Galerie publique en défilement horizontal automatique */}
      {proofs.length === 0 ? (
        <div className="stadium-card rounded-3xl p-8 text-center text-sm text-slate-400">
          Aucune capture de résultat publiée pour le moment.
        </div>
      ) : (() => {
        const repeatCount = Math.max(1, Math.ceil(4 / proofs.length));
        const baseStrip: ResultProofDTO[] = [];
        for (let r = 0; r < repeatCount; r++) {
          baseStrip.push(...proofs);
        }
        const marqueeItems = [...baseStrip, ...baseStrip];
        const durationSec = Math.max(24, baseStrip.length * 8);

        return (
          <div className="relative overflow-hidden rounded-3xl py-2">
            {/* Fondus latéraux subtils */}
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-14 bg-gradient-to-r from-[#08101d] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-14 bg-gradient-to-l from-[#08101d] to-transparent" />

            <div
              className={`results-marquee-track flex items-stretch gap-5 px-2 ${
                paused || zoomed ? "is-paused" : ""
              }`}
              style={{ "--marquee-duration": `${durationSec}s` } as CSSProperties}
            >
              {marqueeItems.map((pr, idx) => (
                <article
                  key={`${pr.id}-${idx}`}
                  className="stadium-card rounded-3xl overflow-hidden flex flex-col w-[300px] sm:w-[345px] shrink-0"
                >
                  <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-3 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase ${
                          pr.category === "VIP"
                            ? "bg-vip-400/20 text-vip-300"
                            : pr.category === "SINGLE"
                              ? "bg-albiceleste-500/20 text-albiceleste-300"
                              : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {pr.category === "VIP"
                          ? "VIP"
                          : pr.category === "SINGLE"
                            ? "Unique"
                            : "Gratuit"}
                      </span>
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                        Validé ✓
                      </span>
                    </div>
                    <span className="font-display text-xl font-extrabold text-vip-300">
                      Cote {pr.odds}
                    </span>
                  </div>

                  <div className="px-5 pt-3 pb-3">
                    <h3 className="font-display text-2xl font-extrabold text-white leading-tight line-clamp-2">
                      {pr.title}
                    </h3>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-400">
                      <Calendar className="h-3.5 w-3.5 text-albiceleste-400" />
                      {pr.dateLabel}
                    </p>
                  </div>

                  <div className="px-5 pb-5 mt-auto space-y-3">
                    <div
                      onClick={() => setZoomed(pr)}
                      className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-stadium-950 cursor-pointer group"
                    >
                      <img
                        src={pr.imageUrl}
                        alt={pr.title}
                        className="h-full w-full object-cover object-top group-hover:scale-[1.02] transition-transform"
                      />
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-xl bg-stadium-950/90 border border-albiceleste-400/40 px-3 py-1.5 text-xs font-bold text-white">
                        <Maximize2 className="h-3.5 w-3.5" />
                        Agrandir
                      </span>
                    </div>

                    {isAdmin && (
                      <button
                        onClick={() => handleDelete(pr.id)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Supprimer cette capture
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Lightbox plein écran */}
      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stadium-950/90 backdrop-blur-md p-4"
          onClick={() => setZoomed(null)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-albiceleste-400/35 bg-stadium-900 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-xs font-bold uppercase text-emerald-300">
                  Validé ✓ · Cote {zoomed.odds} · {zoomed.dateLabel}
                </p>
                <h3 className="font-display text-2xl font-extrabold text-white">
                  {zoomed.title}
                </h3>
              </div>
              <button
                onClick={() => setZoomed(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={zoomed.imageUrl}
              alt={zoomed.title}
              className="w-full h-auto rounded-2xl border border-white/10"
            />
          </div>
        </div>
      )}
    </section>
  );
}

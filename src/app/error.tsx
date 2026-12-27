"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, Home, AlertTriangle } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("LMG 27 client error:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="stadium-card rounded-3xl p-8 space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-extrabold uppercase text-white">
            Un petit souci d&apos;affichage est survenu
          </h1>
          <p className="text-sm text-slate-300">
            Cliquez sur le bouton ci-dessous pour recharger la page proprement.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              reset();
              window.location.reload();
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-albiceleste-400 to-albiceleste-600 px-5 py-3 text-sm font-extrabold text-white shadow-glow hover:from-albiceleste-300 hover:to-albiceleste-500 transition"
          >
            <RefreshCw className="h-4 w-4" />
            Recharger la page
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-white/10 transition"
          >
            <Home className="h-4 w-4" />
            Accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

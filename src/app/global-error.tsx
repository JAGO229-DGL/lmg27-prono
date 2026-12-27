"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr" translate="no" className="notranslate">
      <body className="notranslate bg-[#08101D] text-slate-100 min-h-screen flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full rounded-3xl border border-white/10 bg-[#0F1C33] p-8 text-center space-y-5 shadow-2xl">
          <h1 className="text-2xl font-extrabold uppercase text-white">
            Rechargement nécessaire
          </h1>
          <p className="text-sm text-slate-300">
            Une erreur momentanée s&apos;est produite sur le navigateur. Cliquez
            ci-dessous pour réafficher LMG 27 Prono.
          </p>
          <button
            type="button"
            onClick={() => {
              reset();
              window.location.reload();
            }}
            className="inline-flex items-center justify-center rounded-2xl bg-[#6CB4EE] px-6 py-3 text-sm font-extrabold text-[#08101D] hover:brightness-110 transition"
          >
            Recharger LMG 27 Prono
          </button>
        </div>
      </body>
    </html>
  );
}

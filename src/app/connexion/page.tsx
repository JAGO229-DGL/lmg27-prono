"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, User, Phone, ArrowRight, ShieldCheck } from "lucide-react";

function ConnexionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/compte";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { email, password, name, phone };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Une erreur est survenue.");
        setLoading(false);
        return;
      }

      if (data.user?.role === "ADMIN" && redirectTo === "/compte") {
        router.push("/admin");
      } else {
        router.push(redirectTo);
      }
      router.refresh();
    } catch {
      setError("Erreur réseau. Réessayez.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="stadium-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <img
            src="/images/lmg27-jersey.jpg"
            alt="LMG 27"
            className="mx-auto h-16 w-16 rounded-2xl border-2 border-albiceleste-400/50 object-cover shadow-glow"
          />
          <h1 className="font-display text-4xl font-extrabold uppercase text-white">
            {mode === "login" ? "Connexion" : "Créer un compte"}
          </h1>
          <p className="text-sm text-slate-400">
            Accède à tes coupons débloqués et ton pass VIP LMG 27.
          </p>
        </div>

        {/* Switch Login / Register */}
        <div className="grid grid-cols-2 rounded-2xl bg-stadium-950 p-1 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-xl py-2 text-sm font-bold transition ${
              mode === "login"
                ? "bg-albiceleste-500 text-stadium-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Se connecter
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`rounded-xl py-2 text-sm font-bold transition ${
              mode === "register"
                ? "bg-albiceleste-500 text-stadium-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            S&apos;inscrire
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Nom ou Pseudo
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Moussa K."
                    className="w-full rounded-xl border border-white/15 bg-stadium-950 pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:border-albiceleste-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Numéro Mobile Money (optionnel)
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Ex: +225 07 00 00 00 00"
                    className="w-full rounded-xl border border-white/15 bg-stadium-950 pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:border-albiceleste-400 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Adresse Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ton.email@exemple.com"
                className="w-full rounded-xl border border-white/15 bg-stadium-950 pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:border-albiceleste-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/15 bg-stadium-950 pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:border-albiceleste-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-albiceleste-400 to-albiceleste-600 py-3.5 text-sm font-extrabold text-white shadow-glow hover:from-albiceleste-300 hover:to-albiceleste-500 disabled:opacity-60 transition"
          >
            {loading
              ? "Patientez..."
              : mode === "login"
                ? "Se connecter"
                : "Créer mon compte"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="rounded-2xl border border-albiceleste-400/20 bg-stadium-950/80 p-3.5 text-xs text-slate-400 space-y-1">
          <p className="font-bold text-albiceleste-300 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            Comptes de démonstration locaux
          </p>
          <p>
            Admin : <code className="text-slate-200">admin@lmg27prono.com</code> /{" "}
            <code className="text-slate-200">AdminLMG27!</code>
          </p>
          <p>
            Membre : <code className="text-slate-200">membre@lmg27prono.com</code> /{" "}
            <code className="text-slate-200">Membre27!</code>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ConnexionPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-slate-400">Chargement...</div>
      }
    >
      <ConnexionForm />
    </Suspense>
  );
}

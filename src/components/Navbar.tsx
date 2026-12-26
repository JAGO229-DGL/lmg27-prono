"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Crown,
  ShieldCheck,
  Ticket,
  User,
  LogOut,
  Home,
  BarChart3,
  Radio,
  MessageSquare,
} from "lucide-react";

interface NavUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isVip: boolean;
}

export function Navbar({
  user,
  activeMatchesCount,
}: {
  user: NavUser | null;
  activeMatchesCount: number;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const links = [
    { href: "/", label: "Accueil", icon: Home },
    {
      href: "/coupons",
      label: "Matchs",
      icon: Ticket,
      badge: activeMatchesCount > 0 ? activeMatchesCount : undefined,
    },
    { href: "/direct", label: "En direct", icon: Radio, isLive: true },
    { href: "/resultats", label: "Résultats", icon: BarChart3 },
    { href: "/chat-vip", label: "Chat VIP", icon: MessageSquare, isVipLink: true },
    { href: "/compte", label: "Mon Espace", icon: User },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-albiceleste-400/15 bg-stadium-900/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          {/* Logo inspiré du maillot LMG 27 */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative h-10 w-10 sm:h-11 sm:w-11 overflow-hidden rounded-xl border-2 border-albiceleste-400/60 shadow-glow transition-transform group-hover:scale-105">
              <img
                src="/images/lmg27-jersey.jpg"
                alt="LMG 27 Prono"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <div className="leading-none">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-2xl font-extrabold tracking-wide text-white">
                  LMG <span className="text-albiceleste-400">27</span>
                </span>
                <span className="rounded bg-albiceleste-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-albiceleste-300 border border-albiceleste-400/30">
                  PRONO
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-400">
                Pronostics Sportifs
              </p>
            </div>
          </Link>

          {/* Navigation Desktop (4 onglets clairs + Admin si admin) */}
          <nav className="hidden md:flex items-center gap-1">
            {links.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                    active
                      ? link.isLive
                        ? "bg-rose-500/20 text-rose-300 border border-rose-400/40"
                        : link.isVipLink
                          ? "bg-vip-400/20 text-vip-300 border border-vip-400/40"
                          : "bg-albiceleste-500/15 text-albiceleste-300 border border-albiceleste-400/30"
                      : link.isVipLink
                        ? "text-vip-300/90 hover:bg-vip-400/10"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {link.isLive ? (
                    <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                  ) : (
                    <link.icon className="h-4 w-4" />
                  )}
                  <span>{link.label}</span>
                  {link.badge !== undefined && (
                    <span className="rounded-full bg-albiceleste-400/20 px-2 py-0.5 text-[11px] font-extrabold text-albiceleste-300">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  pathname.startsWith("/admin")
                    ? "bg-vip-400/20 text-vip-300 border border-vip-400/40"
                    : "text-vip-300/90 hover:bg-vip-400/10"
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </Link>
            )}
          </nav>

          {/* Actions Droite */}
          <div className="flex items-center gap-2">
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="md:hidden inline-flex items-center gap-1 rounded-xl border border-vip-400/40 bg-vip-400/15 px-2.5 py-1.5 text-xs font-bold text-vip-300"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/compte"
                  className="inline-flex items-center gap-2 rounded-xl border border-albiceleste-400/25 bg-stadium-800/90 px-3 py-2 text-xs sm:text-sm font-semibold text-white hover:border-albiceleste-400/50 transition"
                >
                  {user.role === "ADMIN" ? (
                    <ShieldCheck className="h-4 w-4 text-albiceleste-400" />
                  ) : user.isVip ? (
                    <Crown className="h-4 w-4 text-vip-400" />
                  ) : (
                    <User className="h-4 w-4 text-albiceleste-400" />
                  )}
                  <span className="max-w-[90px] sm:max-w-[120px] truncate">
                    {user.name}
                  </span>
                  {user.role !== "ADMIN" && user.isVip && (
                    <span className="rounded bg-vip-400/20 px-1.5 py-0.5 text-[10px] font-bold text-vip-300">
                      VIP
                    </span>
                  )}
                </Link>
                <button
                  onClick={handleLogout}
                  title="Déconnexion"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-rose-500/15 hover:text-rose-300 transition"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/connexion"
                  className="rounded-xl border border-white/15 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/5 transition"
                >
                  Connexion
                </Link>
                <Link
                  href="/vip"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-vip-300 to-vip-500 px-3 sm:px-4 py-2 text-xs sm:text-sm font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 transition"
                >
                  <Crown className="h-4 w-4" />
                  <span>Devenir VIP</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Navigation mobile fixe en bas d'écran */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-albiceleste-400/20 bg-stadium-950/95 backdrop-blur-xl px-2 py-1.5"
      >
        <div className="grid grid-cols-6 gap-0.5">
          {links.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[9.5px] font-bold transition ${
                  active
                    ? link.isLive
                      ? "text-rose-300 bg-rose-500/15"
                      : link.isVipLink
                        ? "text-vip-300 bg-vip-400/15"
                        : "text-albiceleste-300 bg-albiceleste-500/15"
                    : link.isVipLink
                      ? "text-vip-300/80"
                      : "text-slate-400"
                }`}
              >
                <div className="relative">
                  <link.icon
                    className={`h-4 w-4 ${
                      link.isLive
                        ? "text-rose-400"
                        : link.isVipLink
                          ? "text-vip-400"
                          : ""
                    }`}
                  />
                  {link.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2.5 rounded-full bg-albiceleste-400 px-1 text-[9px] font-extrabold text-stadium-950 leading-tight">
                      {link.badge}
                    </span>
                  )}
                </div>
                <span className="truncate">
                  {link.label === "Mon Espace"
                    ? "Espace"
                    : link.label === "En direct"
                      ? "Direct"
                      : link.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

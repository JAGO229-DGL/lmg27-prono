"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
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
  BellRing,
  X,
} from "lucide-react";

interface NavUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isVip: boolean;
}

interface UnreadToast {
  id: string;
  authorName: string;
  authorRole: string;
  preview: string;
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
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [toast, setToast] = useState<UnreadToast | null>(null);
  const lastNotifiedIdRef = useRef<string | null>(null);

  const canUseVipChat = Boolean(user && (user.isVip || user.role === "ADMIN"));

  // Polling des nouveaux messages du Chat VIP sur toutes les pages du site
  useEffect(() => {
    if (!canUseVipChat) {
      setUnreadChatCount(0);
      return;
    }

    if (pathname.startsWith("/chat-vip")) {
      setUnreadChatCount(0);
      setToast(null);
      return;
    }

    let cancelled = false;

    async function checkUnread() {
      try {
        const res = await fetch("/api/vip-chat/unread", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          unreadCount: number;
          latest: UnreadToast | null;
        };
        setUnreadChatCount(data.unreadCount || 0);

        if (
          data.unreadCount > 0 &&
          data.latest &&
          data.latest.id !== lastNotifiedIdRef.current
        ) {
          lastNotifiedIdRef.current = data.latest.id;
          setToast(data.latest);

          // Notification navigateur si autorisée
          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification(
              `LMG 27 Chat VIP — ${
                data.latest.authorRole === "ADMIN"
                  ? "Admin LMG 27"
                  : data.latest.authorName
              }`,
              {
                body: data.latest.preview,
                icon: "/images/lmg27-logo.png",
              }
            );
          }
        }
      } catch {
        // ignore
      }
    }

    checkUnread();
    const timer = setInterval(checkUnread, 10_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [canUseVipChat, pathname]);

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
    {
      href: "/chat-vip",
      label: "Chat VIP",
      icon: MessageSquare,
      isVipLink: true,
      unread: unreadChatCount > 0 ? unreadChatCount : undefined,
    },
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
          {/* Logo LMG 27 */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative h-10 w-10 sm:h-11 sm:w-11 overflow-hidden rounded-xl border-2 border-albiceleste-400/60 shadow-glow transition-transform group-hover:scale-105">
              <img
                src="/images/lmg27-logo.png"
                alt="LMG 27 Prono"
                width={44}
                height={44}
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

          {/* Navigation Desktop */}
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
                  {link.unread !== undefined && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white animate-pulse">
                      {link.unread}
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

      {/* Notification Toast temps réel pour les nouveaux messages Chat VIP */}
      {toast && !pathname.startsWith("/chat-vip") && (
        <div className="fixed top-20 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-vip-400/50 bg-stadium-900/95 p-4 shadow-2xl shadow-vip-500/20 backdrop-blur-xl">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vip-400/20 border border-vip-400/40 text-vip-300">
              <BellRing className="h-5 w-5 animate-bounce" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-vip-300">
                  Nouveau message Chat VIP
                </p>
                <button
                  onClick={() => setToast(null)}
                  aria-label="Fermer la notification"
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs font-bold text-white">
                {toast.authorRole === "ADMIN"
                  ? "Admin LMG 27"
                  : toast.authorName}
              </p>
              <p className="text-xs text-slate-300 line-clamp-2">
                {toast.preview}
              </p>
              <div className="pt-1">
                <Link
                  href="/chat-vip"
                  onClick={() => setToast(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-vip-400 px-3 py-1.5 text-xs font-extrabold text-stadium-950 hover:bg-vip-300 transition"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Lire &amp; Répondre →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation mobile fixe en bas d'écran */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-albiceleste-400/20 bg-stadium-950/95 backdrop-blur-xl px-1.5 py-1.5"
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
                  {link.unread !== undefined && (
                    <span className="absolute -top-1.5 -right-2.5 rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white leading-tight animate-pulse">
                      {link.unread}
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

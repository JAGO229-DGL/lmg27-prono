import type { Metadata } from "next";
import { Barlow_Condensed, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SupportWidget } from "@/components/SupportWidget";
import { getCurrentUser, isVipActive } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activeCouponWhere } from "@/lib/coupons";

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://lmg27prono.com"
  ),
  title: "LMG 27 Prono — Pronostics Sportifs, Matchs Uniques & VIP",
  description:
    "Pronostics gratuits du jour, matchs uniques à 1 000 FCFA et abonnements VIP tout inclus sur LMG 27 Prono.",
  icons: {
    icon: "/images/lmg27-jersey.jpg",
    apple: "/images/lmg27-jersey.jpg",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "https://lmg27prono.com",
    siteName: "LMG 27 Prono",
    title: "LMG 27 Prono — Pronostics Sportifs, Matchs Uniques & VIP",
    description:
      "Pronostics gratuits du jour, matchs uniques à 1 000 FCFA et abonnements VIP tout inclus (1 sem, 2 sem, 1 mois).",
    images: [
      {
        url: "/images/lmg27-jersey.jpg",
        width: 960,
        height: 1280,
        alt: "LMG 27 Prono — Pronostics Sportifs Officiels",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "LMG 27 Prono — Pronostics Sportifs & VIP",
    description:
      "Pronostics gratuits du jour, matchs uniques à 1 000 FCFA et abonnements VIP tout inclus.",
    images: ["/images/lmg27-jersey.jpg"],
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, activeMatchesCount] = await Promise.all([
    getCurrentUser(),
    prisma.coupon.count({ where: activeCouponWhere() }),
  ]);

  const navUser = user
    ? {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVip: isVipActive(user.vipExpiresAt),
      }
    : null;

  return (
    <html
      lang="fr"
      className={`${barlowCondensed.variable} ${plusJakarta.variable}`}
    >
      <body className="font-sans text-slate-100 antialiased selection:bg-albiceleste-400/30 selection:text-white flex flex-col min-h-screen pb-16 md:pb-0">
        {/* Bandeau fin aux couleurs du maillot LMG 27 */}
        <div className="h-1 w-full albiceleste-stripe-bar" />

        <Navbar user={navUser} activeMatchesCount={activeMatchesCount} />

        <main className="flex-1">{children}</main>

        <Footer />

        <SupportWidget />
      </body>
    </html>
  );
}

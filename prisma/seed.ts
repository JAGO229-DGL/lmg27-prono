import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import Jimp from "jimp";
import { saveCouponScreenshot, ensureStorageDirs } from "../src/lib/image-blur";

const prisma = new PrismaClient();

async function createDemoCouponImage(params: {
  label: string;
  odds: string;
  matches: string[];
  code: string;
  accentHex: number;
}): Promise<Buffer> {
  const width = 760;
  const height = 960;
  const img = new Jimp(width, height, 0x0a1324ff);

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < width; x++) {
      img.setPixelColor(params.accentHex, x, y);
    }
  }

  for (let y = 36; y < 170; y++) {
    for (let x = 36; x < width - 36; x++) {
      img.setPixelColor(0x11213bff, x, y);
    }
  }

  for (let i = 0; i < params.matches.length; i++) {
    const top = 210 + i * 165;
    for (let y = top; y < top + 135; y++) {
      for (let x = 36; x < width - 36; x++) {
        img.setPixelColor(0x162947ff, x, y);
      }
    }
    for (let y = top; y < top + 135; y++) {
      for (let x = 36; x < 46; x++) {
        img.setPixelColor(params.accentHex, x, y);
      }
    }
  }

  for (let y = 760; y < 905; y++) {
    for (let x = 36; x < width - 36; x++) {
      img.setPixelColor(0x10284aff, x, y);
    }
  }

  const font32 = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
  const font16 = await Jimp.loadFont(Jimp.FONT_SANS_16_WHITE);

  img.print(font32, 60, 58, "LMG 27 PRONO - COUPON OFFICIEL");
  img.print(font16, 60, 114, `${params.label}   |   CODE : ${params.code}`);

  params.matches.forEach((line, idx) => {
    const top = 210 + idx * 165;
    img.print(font16, 68, top + 24, `SELECTION #${idx + 1}`);
    img.print(font32, 68, top + 58, line);
  });

  img.print(font16, 60, 784, "COTE TOTALE DU COUPON");
  img.print(font32, 60, 822, `COTE ${params.odds}   -   MISE CONSEILLEE 5% BANKROLL`);

  return img.getBufferAsync(Jimp.MIME_PNG);
}

async function main() {
  console.log("Initialisation de la base LMG 27 Prono...");
  await ensureStorageDirs();

  // 1. Paramètres du site
  const settings = [
    { key: "announcement_bar", value: "" },
    { key: "win_rate_label", value: "84%" },
    { key: "community_count", value: "12 500+" },
  ];

  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      create: s,
      update: {},
    });
  }

  // 2. Plans VIP exacts : 1 semaine 15 000, 2 semaines 25 000, 1 mois 40 000 FCFA
  const vipPlans = [
    {
      slug: "vip-1w",
      name: "VIP 1 Semaine",
      subtitle: "Accès complet pendant 7 jours",
      badge: "RAPIDE",
      durationDays: 7,
      priceFcfa: 15000,
      savingsText: "Accès immédiat 7 jours",
      featuresJson: JSON.stringify([
        "Tous les coupons VIP du jour inclus",
        "Tous les Matchs Uniques (1 000 FCFA) débloqués",
        "Codes coupons bookmakers copiables en 1 clic",
        "Activation immédiate via SasPay",
      ]),
      sortOrder: 1,
    },
    {
      slug: "vip-2w",
      name: "VIP 2 Semaines",
      subtitle: "Le choix préféré des membres",
      badge: "POPULAIRE",
      durationDays: 14,
      priceFcfa: 25000,
      savingsText: "Économisez 5 000 FCFA",
      featuresJson: JSON.stringify([
        "14 jours d'accès illimité à tous les coupons VIP",
        "Tous les Matchs Uniques grosses cotes inclus",
        "Codes coupons bookmakers + gestion de mise",
        "Sans renouvellement automatique",
      ]),
      sortOrder: 2,
    },
    {
      slug: "vip-1m",
      name: "VIP 1 Mois",
      subtitle: "L'offre la plus rentable sur 30 jours",
      badge: "MEILLEURE OFFRE",
      durationDays: 30,
      priceFcfa: 40000,
      savingsText: "Économisez 20 000 FCFA",
      featuresJson: JSON.stringify([
        "30 jours complets d'accès VIP tout inclus",
        "Tous nos combinés VIP + tous les Matchs Uniques",
        "Toutes les compétitions : Europe, CAN & Coupes",
        "Support membre prioritaire inclus",
      ]),
      sortOrder: 3,
    },
  ];

  // Désactiver les anciens slugs si présents
  await prisma.vipPlan.updateMany({
    where: { slug: { notIn: vipPlans.map((p) => p.slug) } },
    data: { isActive: false },
  });

  for (const plan of vipPlans) {
    await prisma.vipPlan.upsert({
      where: { slug: plan.slug },
      create: { ...plan, isActive: true },
      update: {
        name: plan.name,
        subtitle: plan.subtitle,
        badge: plan.badge,
        durationDays: plan.durationDays,
        priceFcfa: plan.priceFcfa,
        savingsText: plan.savingsText,
        featuresJson: plan.featuresJson,
        isActive: true,
        sortOrder: plan.sortOrder,
      },
    });
  }

  // 3. Compte Admin (configurable via ADMIN_EMAIL / ADMIN_PASSWORD dans Render)
  const adminEmail = (
    process.env.ADMIN_EMAIL || "admin@lmg27prono.com"
  )
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminLMG27!";
  const adminHash = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      name: "LMG 27 Admin",
      phone: null,
      passwordHash: adminHash,
      role: "ADMIN",
      vipExpiresAt: null,
    },
    update: {
      role: "ADMIN",
      vipExpiresAt: null,
    },
  });

  // Nettoyer tout ancien abonnement fictif (365j) ou faux téléphone sur le compte Admin
  await prisma.user.updateMany({
    where: { role: "ADMIN" },
    data: { vipExpiresAt: null },
  });
  await prisma.user.updateMany({
    where: {
      role: "ADMIN",
      phone: { in: ["+22900000027", "+2250700000027"] },
    },
    data: { phone: null },
  });

  const seedDemo =
    (process.env.SEED_DEMO_DATA || "true").toLowerCase() !== "false";

  if (!seedDemo) {
    // Supprimer toutes les données de test/démo en production
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            "membre@lmg27prono.com",
            ...(adminEmail !== "admin@lmg27prono.com"
              ? ["admin@lmg27prono.com"]
              : []),
          ],
        },
      },
    });

    await prisma.coupon.deleteMany({
      where: {
        bookmakerCode: {
          in: [
            "LMG27-UCL4",
            "LMG27-PL1K",
            "LMG27-LIGA",
            "LMG27-LIGA5",
            "LMG27-FREE",
            "LMG27-WIN27",
          ],
        },
      },
    });
  } else {
    const memberHash = await bcrypt.hash("Membre27!", 10);
    await prisma.user.upsert({
      where: { email: "membre@lmg27prono.com" },
      create: {
        email: "membre@lmg27prono.com",
        name: "Koffi Junior",
        phone: "+2290100000000",
        passwordHash: memberHash,
        role: "USER",
        vipExpiresAt: null,
      },
      update: {},
    });
  }

  // Sécurité : remplir uniquement les matchs uniques sans prix (sans jamais écraser les 1 000 F ou 2 000 F)
  await prisma.coupon.updateMany({
    where: { accessType: "SINGLE", priceFcfa: { lte: 0 } },
    data: { priceFcfa: 1000 },
  });

  // 4. Coupons de démonstration si base vide et SEED_DEMO_DATA != false
  const existingCount = await prisma.coupon.count();
  if (seedDemo && existingCount === 0) {
    const now = Date.now();
    const hour = 60 * 60 * 1000;

    const demoCoupons = [
      {
        title: "Combiné VIP Soirée Européenne",
        sport: "Football",
        competition: "Ligue des Champions",
        odds: "4.25",
        confidence: 92,
        accessType: "VIP",
        priceFcfa: 0,
        status: "PENDING",
        note: "Analyse haute confiance sur 3 grosses affiches européennes. Mise conseillée : 5% de bankroll.",
        bookmakerCode: "LMG27-UCL4",
        kickoffAt: new Date(now + 4 * hour),
        isFeatured: true,
        accentHex: 0xf5c451ff,
        matches: [
          "Real Madrid vs Inter - Plus de 1.5 buts",
          "Arsenal vs Porto - Victoire Arsenal",
          "Bayern Munich vs Lazio - Bayern gagne",
        ],
      },
      {
        title: "Match Unique — Choc Premier League",
        sport: "Football",
        competition: "Premier League",
        odds: "2.35",
        confidence: 90,
        accessType: "SINGLE",
        priceFcfa: 1000,
        status: "PENDING",
        note: "Pronostic ciblé sur le choc du soir avec forte value sur les buts.",
        bookmakerCode: "LMG27-PL1K",
        kickoffAt: new Date(now + 3 * hour),
        isFeatured: true,
        accentHex: 0x6cb4eeff,
        matches: [
          "Man City vs Liverpool - Les 2 marquent",
          "Man City vs Liverpool - Plus de 2.5 buts",
        ],
      },
      {
        title: "Match Unique — Affiche Liga",
        sport: "Football",
        competition: "La Liga",
        odds: "2.15",
        confidence: 88,
        accessType: "SINGLE",
        priceFcfa: 1000,
        status: "PENDING",
        note: "Ticket ciblé sur la Liga avec belle cote à 1 000 FCFA.",
        bookmakerCode: "LMG27-LIGA",
        kickoffAt: new Date(now + 5 * hour),
        isFeatured: true,
        accentHex: 0x6cb4eeff,
        matches: [
          "FC Barcelone vs Sevilla - Victoire Barca",
          "Atletico vs Betis - Double chance 1X",
        ],
      },
      {
        title: "Pronostic Gratuit — Safe du Jour",
        sport: "Football",
        competition: "Serie A & Ligue 1",
        odds: "1.78",
        confidence: 86,
        accessType: "FREE",
        priceFcfa: 0,
        status: "PENDING",
        note: "Offert chaque jour pour découvrir la qualité des analyses LMG 27.",
        bookmakerCode: "LMG27-FREE",
        kickoffAt: new Date(now + 2 * hour),
        isFeatured: true,
        accentHex: 0x34d399ff,
        matches: [
          "PSG vs Rennes - Victoire PSG",
          "AC Milan vs Torino - 1X & +1.5 buts",
        ],
      },
      {
        title: "Combiné VIP Validé — Soirée LMG 27",
        sport: "Football",
        competition: "Coupes & Championnats",
        odds: "3.80",
        confidence: 91,
        accessType: "VIP",
        priceFcfa: 0,
        status: "WON",
        note: "Encaissé sans trembler ! Tous les matchs validés dès la 70e minute.",
        bookmakerCode: "LMG27-WIN27",
        kickoffAt: new Date(now - 18 * hour),
        isFeatured: false,
        accentHex: 0x34d399ff,
        matches: [
          "River Plate vs Racing - Plus de 1.5 buts",
          "Inter Milan vs Roma - Inter gagne",
          "Dortmund vs Stuttgart - Les 2 marquent",
        ],
      },
    ];

    for (const item of demoCoupons) {
      const buf = await createDemoCouponImage({
        label: `${item.accessType} | ${item.competition.toUpperCase()}`,
        odds: item.odds,
        matches: item.matches,
        code: item.bookmakerCode,
        accentHex: item.accentHex,
      });

      const saved = await saveCouponScreenshot(buf, `${item.bookmakerCode}.png`, "image/png");

      await prisma.coupon.create({
        data: {
          title: item.title,
          sport: item.sport,
          competition: item.competition,
          odds: item.odds,
          confidence: item.confidence,
          accessType: item.accessType,
          priceFcfa: item.priceFcfa,
          status: item.status,
          note: item.note,
          bookmakerCode: item.bookmakerCode,
          kickoffAt: item.kickoffAt,
          isFeatured: item.isFeatured,
          privateImageFile: saved.privateImageFile,
          previewImagePath: saved.previewImagePath,
          authorId: admin.id,
        },
      });
    }
  }

  console.log("Seed LMG 27 Prono terminé avec succès !");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

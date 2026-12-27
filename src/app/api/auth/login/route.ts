import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email et mot de passe requis." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { error: "Identifiants incorrects." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Identifiants incorrects." },
        { status: 401 }
      );
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const now = new Date();
    const isReturning = Boolean(user.lastLoginAt);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        isOnline: true,
        lastLoginAt: now,
        lastSeenAt: now,
        currentPath: "/",
        currentAction: isReturning
          ? "Vient de se reconnecter sur le site"
          : "Vient de se connecter sur le site",
      },
    });

    if (user.role !== "ADMIN") {
      await prisma.userActivityLog.create({
        data: {
          userId: user.id,
          eventType: isReturning ? "RECONNECT" : "LOGIN",
          detail: isReturning
            ? "S'est reconnecté à son compte"
            : "Connexion au compte",
          path: "/connexion",
        },
      });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        vipExpiresAt: user.vipExpiresAt,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Erreur lors de la connexion." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { getCurrentUser, isVipActive, getVipDaysRemaining } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({
    user: {
      ...user,
      isVip: isVipActive(user.vipExpiresAt),
      vipDaysRemaining: getVipDaysRemaining(user.vipExpiresAt),
    },
  });
}

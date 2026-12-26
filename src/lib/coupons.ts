import type { Prisma } from "@prisma/client";

/**
 * Retourne true si un coupon en cours (PENDING) a atteint ou dépassé son heure de coup d'envoi.
 */
export function isCouponExpired(coupon: {
  status: string;
  kickoffAt: Date | string | null;
}): boolean {
  if (coupon.status !== "PENDING") return false;
  if (!coupon.kickoffAt) return false;
  const ts =
    typeof coupon.kickoffAt === "string"
      ? new Date(coupon.kickoffAt).getTime()
      : coupon.kickoffAt.getTime();
  return Number.isFinite(ts) && ts <= Date.now();
}

/**
 * Filtre Prisma pour les coupons actifs disponibles sur le site (non commencés).
 */
export function activeCouponWhere(
  extra: Prisma.CouponWhereInput = {}
): Prisma.CouponWhereInput {
  return {
    ...extra,
    status: "PENDING",
    OR: [{ kickoffAt: null }, { kickoffAt: { gt: new Date() } }],
  };
}

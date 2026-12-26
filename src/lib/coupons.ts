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
 * Retourne true si le coupon est programmé pour une publication future.
 */
export function isCouponScheduled(coupon: {
  publishAt?: Date | string | null;
}): boolean {
  if (!coupon.publishAt) return false;
  const ts =
    typeof coupon.publishAt === "string"
      ? new Date(coupon.publishAt).getTime()
      : coupon.publishAt.getTime();
  return Number.isFinite(ts) && ts > Date.now();
}

/**
 * Filtre Prisma pour les coupons actifs visibles publiquement (publiés et non commencés).
 */
export function activeCouponWhere(
  extra: Prisma.CouponWhereInput = {}
): Prisma.CouponWhereInput {
  const now = new Date();
  return {
    ...extra,
    status: "PENDING",
    AND: [
      { OR: [{ kickoffAt: null }, { kickoffAt: { gt: now } }] },
      { OR: [{ publishAt: null }, { publishAt: { lte: now } }] },
    ],
  };
}

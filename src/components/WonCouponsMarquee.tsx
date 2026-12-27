"use client";

import { useState, type CSSProperties } from "react";
import { Trophy, Pause, Play } from "lucide-react";
import { CouponCard, type CouponDTO } from "./CouponCard";

export function WonCouponsMarquee({ coupons }: { coupons: CouponDTO[] }) {
  const [paused, setPaused] = useState(false);

  if (coupons.length === 0) return null;

  const repeatCount = Math.max(1, Math.ceil(4 / coupons.length));
  const baseStrip: CouponDTO[] = [];
  for (let r = 0; r < repeatCount; r++) {
    baseStrip.push(...coupons);
  }
  const marqueeItems = [...baseStrip, ...baseStrip];
  const durationSec = Math.max(26, baseStrip.length * 8);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-albiceleste-400" />
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              Coupons Clôturés Gagnés ({coupons.length})
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Défilement horizontal automatique · Survolez une carte pour la mettre en pause.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-full border border-albiceleste-400/30 bg-albiceleste-500/10 px-3.5 py-1.5 text-xs font-bold text-albiceleste-200 hover:bg-albiceleste-500/20 transition"
        >
          {paused ? (
            <>
              <Play className="h-3.5 w-3.5" />
              Reprendre
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5" />
              Pause
            </>
          )}
        </button>
      </div>

      <div className="relative overflow-hidden rounded-3xl py-2">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-14 bg-gradient-to-r from-[#08101d] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-14 bg-gradient-to-l from-[#08101d] to-transparent" />

        <div
          className={`results-marquee-track flex items-stretch gap-5 px-2 ${
            paused ? "is-paused" : ""
          }`}
          style={{ "--marquee-duration": `${durationSec}s` } as CSSProperties}
        >
          {marqueeItems.map((c, idx) => (
            <div
              key={`${c.id}-${idx}`}
              className="w-[310px] sm:w-[355px] shrink-0"
            >
              <CouponCard coupon={c} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

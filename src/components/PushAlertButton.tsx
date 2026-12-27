"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing, BellOff, Loader2, Smartphone } from "lucide-react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushAlertButton({
  variant = "banner",
}: {
  variant?: "compact" | "banner";
}) {
  const [supported, setSupported] = useState(true);
  const [isIosSafariBrowser, setIsIosSafariBrowser] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const ua = navigator.userAgent || "";
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      Boolean((navigator as unknown as { standalone?: boolean }).standalone);

    if (isIos && !isStandalone) {
      setIsIosSafariBrowser(true);
    }

    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setSupported(false);
      return;
    }

    // Vérifier si cet appareil est déjà abonné aux notifications Push
    navigator.serviceWorker
      .getRegistration("/sw.js")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => {
        if (sub && Notification.permission === "granted") {
          setSubscribed(true);
          // Resynchroniser silencieusement l'abonnement côté serveur
          const json = sub.toJSON();
          if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
            fetch("/api/push/subscribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                endpoint: json.endpoint,
                keys: json.keys,
                sendWelcome: false,
              }),
            }).catch(() => {});
          }
        }
      })
      .catch(() => {});
  }, []);

  async function handleEnable() {
    setStatusMsg(null);
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setStatusMsg(
        isIosSafariBrowser
          ? "Sur iPhone : appuyez sur Partager → Sur l'écran d'accueil, puis ouvrez l'app LMG 27 pour activer les alertes."
          : "Votre navigateur ne supporte pas les notifications Push."
      );
      return;
    }

    setLoading(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setStatusMsg(
          "Autorisation refusée. Activez les notifications pour lmg27prono.com dans les réglages de votre navigateur."
        );
        return;
      }

      const keyRes = await fetch("/api/push/vapid-key");
      const keyData = await keyRes.json();
      if (!keyRes.ok || !keyData.publicKey) {
        setStatusMsg("Impossible d'initialiser la clé Push.");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const appKey = urlBase64ToUint8Array(keyData.publicKey);
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appKey.buffer as ArrayBuffer,
        });
      }

      const json = sub.toJSON();
      const saveRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
          sendWelcome: true,
        }),
      });

      if (!saveRes.ok) {
        const err = await saveRes.json().catch(() => ({}));
        setStatusMsg(err.error || "Erreur d'enregistrement Push.");
        return;
      }

      setSubscribed(true);
      setStatusMsg(
        "Alertes téléphone activées ! Vous recevrez les notifications même site fermé."
      );
    } catch {
      setStatusMsg(
        isIosSafariBrowser
          ? "Sur iPhone : ajoutez d'abord le site à l'écran d'accueil (Partager → Sur l'écran d'accueil)."
          : "Impossible d'activer les notifications sur cet appareil."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDisable() {
    setLoading(true);
    setStatusMsg(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => {});
        await sub.unsubscribe().catch(() => {});
      }
      setSubscribed(false);
      setStatusMsg("Alertes Push désactivées sur cet appareil.");
    } finally {
      setLoading(false);
    }
  }

  if (variant === "compact") {
    return (
      <div className="flex items-center gap-1.5">
        {subscribed ? (
          <button
            type="button"
            onClick={handleDisable}
            disabled={loading}
            title="Cliquer pour désactiver sur cet appareil"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition"
          >
            <BellRing className="h-3.5 w-3.5" />
            Alertes téléphone actives
          </button>
        ) : (
          <button
            type="button"
            onClick={handleEnable}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-vip-400/50 bg-vip-400/20 px-3 py-1.5 text-xs font-extrabold text-vip-200 hover:bg-vip-400/30 transition"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Bell className="h-3.5 w-3.5" />
            )}
            Activer les alertes
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-vip-400/35 bg-gradient-to-r from-vip-400/15 via-stadium-900 to-albiceleste-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-vip-400/20 border border-vip-400/40 text-vip-300">
          <Smartphone className="h-5 w-5" />
        </div>
        <div className="space-y-0.5">
          <p className="text-sm font-extrabold text-white">
            {subscribed
              ? "Alertes Push activées sur cet appareil"
              : "Recevez les alertes VIP sur votre téléphone (même site fermé)"}
          </p>
          <p className="text-xs text-slate-300 leading-relaxed">
            {subscribed
              ? "Vous serez notifié instantanément sur votre écran verrouillé dès qu'un coupon VIP ou un message Admin arrive."
              : "Activez les notifications Push pour recevoir chaque nouveau coupon VIP et chaque message de LMG 27 directement sur votre écran verrouillé."}
          </p>
          {isIosSafariBrowser && !subscribed && (
            <p className="text-[11px] text-vip-300 pt-1">
              Astuce iPhone : appuyez sur Partager → « Sur l&apos;écran d&apos;accueil » pour activer les alertes sur l&apos;écran verrouillé.
            </p>
          )}
          {statusMsg && (
            <p className="text-[11px] font-semibold text-albiceleste-300 pt-1">
              {statusMsg}
            </p>
          )}
        </div>
      </div>

      <div className="shrink-0">
        {subscribed ? (
          <button
            type="button"
            onClick={handleDisable}
            disabled={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/10 transition"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <BellOff className="h-3.5 w-3.5" />
            )}
            Désactiver
          </button>
        ) : (
          <button
            type="button"
            onClick={handleEnable}
            disabled={loading || (!supported && !isIosSafariBrowser)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-vip-300 to-vip-500 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-stadium-950 shadow-glow-vip hover:brightness-105 disabled:opacity-50 transition"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            Activer les alertes
          </button>
        )}
      </div>
    </div>
  );
}

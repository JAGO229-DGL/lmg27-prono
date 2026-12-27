"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function PresenceTracker({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!enabled) return;

    function sendPing() {
      if (document.visibilityState === "hidden") return;
      fetch("/api/presence/ping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathname || "/" }),
        keepalive: true,
      }).catch(() => {});
    }

    function sendLeave() {
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon("/api/presence/leave", new Blob([], { type: "text/plain" }));
      } else {
        fetch("/api/presence/leave", {
          method: "POST",
          keepalive: true,
        }).catch(() => {});
      }
    }

    function handleVisibility() {
      if (document.visibilityState === "visible") {
        sendPing();
      }
    }

    sendPing();
    const interval = setInterval(sendPing, 25_000);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", sendLeave);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", sendLeave);
    };
  }, [enabled, pathname]);

  return null;
}

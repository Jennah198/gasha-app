"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useTx } from "@/lib/i18n";

const subscribe = (onChange: () => void) => {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
};

/** Browser connectivity. `navigator.onLine` can say online on a network with no internet, so
 * callers that fetch should still handle a failed request. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

/** Registers /sw.js in production builds. In development it would cache HMR chunks. */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // A worker left over from a local production run would serve stale chunks to the dev server
      // and the page would never hydrate. Remove it and reload once.
      void navigator.serviceWorker.getRegistrations().then(async (regs) => {
        if (!regs.length) return;
        await Promise.all(regs.map((r) => r.unregister()));
        await caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k))));
        if (navigator.serviceWorker.controller) location.reload();
      });
      return;
    }
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    // Hand the worker the files this first visit loaded before it took control.
    void navigator.serviceWorker.ready.then((reg) => {
      const urls = performance.getEntriesByType("resource").map((e) => e.name);
      reg.active?.postMessage({ type: "cache-urls", urls });
    });
  }, []);
  return null;
}

export function OfflineBanner() {
  const online = useOnline();
  const tx = useTx();
  if (online) return null;
  return (
    <div role="status" className="bg-lilac text-ink/80 text-sm border-b border-line">
      <p className="mx-auto max-w-6xl px-4 py-2">
        {tx(
          "You're offline. Analysis on this device, your vault, the directory, Learn and link check still work.",
          "ከመስመር ውጭ ነዎት። በዚህ መሣሪያ ላይ የሚደረግ ትንተና፣ ማስቀመጫዎ፣ የአገልግሎት ማውጫው፣ ግንዛቤ እና ሊንክ ፍተሻ አሁንም ይሰራሉ።",
        )}
      </p>
    </div>
  );
}

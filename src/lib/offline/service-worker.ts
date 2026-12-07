/** Registers /sw.js (offline cache + push). Safe to call repeatedly. */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    // /sw.js tells the worker whether this is a dev server (no caching there).
    return await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  } catch (error) {
    console.warn("Service worker registration failed", error);
    return null;
  }
}

/** Removes cached API data from the device (used on sign-out). */
export async function clearOfflineData() {
  if (typeof caches !== "undefined") {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("vet-api") || k.startsWith("vet-pages")).map((k) => caches.delete(k)));
  }
}

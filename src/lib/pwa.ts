const DELEGATED_PREVIEW_HOST = "id-preview--a1d010aa-84f2-4fa8-ad58-9a6d53178d5a.lovable.app";
const PROJECT_DEV_HOST = "project--a1d010aa-84f2-4fa8-ad58-9a6d53178d5a-dev";

function isPreviewHostname(hostname: string): boolean {
  const firstLabel = hostname.split(".")[0] ?? "";
  const previewDomain =
    hostname.endsWith(".lovable.app") ||
    hostname.endsWith(".gpt-eng.com") ||
    hostname.endsWith(".gptengineer.run");

  return (
    (previewDomain && /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(firstLabel)) ||
    hostname === DELEGATED_PREVIEW_HOST ||
    [".lovable.app", ".gpt-eng.com", ".gptengineer.run"].some(
      (domain) => hostname === `${PROJECT_DEV_HOST}${domain}`,
    ) ||
    hostname === "lovableproject.com" ||
    hostname.endsWith(".lovableproject.com") ||
    hostname === "lovableproject-dev.com" ||
    hostname.endsWith(".lovableproject-dev.com") ||
    hostname === "beta.lovable.dev" ||
    hostname.endsWith(".beta.lovable.dev")
  );
}

async function unregisterAppWorkers(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations();
  const appWorkerUrl = new URL("/sw.js", window.location.origin).href;

  await Promise.all(
    registrations
      .filter((registration) =>
        [registration.active, registration.waiting, registration.installing].some(
          (worker) => worker?.scriptURL === appWorkerUrl,
        ),
      )
      .map((registration) => registration.unregister()),
  );
}

/** Único ponto de registro do service worker do aplicativo. */
export async function registerAppServiceWorker(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  const hostname = window.location.hostname.toLowerCase();
  const refused =
    !import.meta.env.PROD ||
    window.self !== window.top ||
    isPreviewHostname(hostname) ||
    new URLSearchParams(window.location.search).get("sw") === "off";

  if (refused) {
    await unregisterAppWorkers();
    return;
  }

  try {
    const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;

    // A página atual entra no cache de navegação NetworkFirst após o registro.
    const cache = await caches.open(`workbox-runtime-${registration.scope}`);
    const cachedRequests = await cache.keys();
    const currentPage = new URL(window.location.pathname, window.location.origin).href;
    if (!cachedRequests.some((request) => request.url === currentPage)) {
      await cache.add(window.location.pathname);
    }
  } catch {
    // A instalação pode falhar sem impedir o uso normal do aplicativo.
  }
}

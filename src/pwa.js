export const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#0f172a"/>
  <rect x="64" y="64" width="384" height="384" rx="76" fill="#f97316"/>
  <path d="M180 256a56 56 0 0 1 56-56h40v36h-40a20 20 0 0 0 0 40h40v36h-40a56 56 0 0 1-56-56zm152-56h-40v36h40a20 20 0 0 1 0 40h-40v36h40a56 56 0 0 0 0-112zm-96 56a18 18 0 0 1 18-18h0a18 18 0 0 1 18 18h0a18 18 0 0 1-18 18h0a18 18 0 0 1-18-18z" fill="#ffffff"/>
</svg>`;

export const SERVICE_WORKER_JS = `const CACHE_NAME = "og-affiliate-assets-v1";
const ASSETS = ["/manifest.json", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;
  if (ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
  }
});
`;

export function manifestJson() {
  return JSON.stringify({
    name: "OG Affiliate Link Generator",
    short_name: "OG Affiliate",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#f97316",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any maskable",
      },
    ],
  });
}

const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;
const SEVEN_DAYS_MS = SEVEN_DAYS_SECONDS * 1000;

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isValidHttpUrl(raw) {
  try {
    const u = new URL((raw || "").trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function randomSlug(len = 6) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-";
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

// Pakai tanggal WIB (UTC+7) agar pergantian hari sesuai waktu lokal Indonesia
function getDayKey(date = new Date()) {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 10); // YYYY-MM-DD
}

async function loadItemsBySlugs(env, slugs) {
  const items = [];
  for (const slug of slugs) {
    const raw = await env.LINKS_KV.get(`link:${slug}`);
    if (raw) {
      items.push({ slug, ...JSON.parse(raw) });
    }
  }
  return items;
}

function renderCardList(origin, items, emptyText) {
  if (!items.length) {
    return `<p class="empty">${escapeHtml(emptyText)}</p>`;
  }
  return items
    .map((item) => {
      const shareUrl = `${origin}/p/${encodeURIComponent(item.slug)}`;
      const dateLabel = item.created_at ? item.created_at.slice(0, 10) : "";
      return `
      <div class="card">
        <img src="${escapeHtml(item.image_url)}" alt="Preview" />
        <div class="meta">
          <div class="badge">${escapeHtml(dateLabel)}</div>
          <div>Share URL:</div>
          <div class="url-box">${escapeHtml(shareUrl)}</div>
          <div>Target: <a href="${escapeHtml(item.affiliate_url)}" target="_blank" rel="noopener">${escapeHtml(item.affiliate_url)}</a></div>
        </div>
      </div>`;
    })
    .join("\n");
}

function renderIndexPage(origin, todayKey, todayItems, archiveItems, errorMsg = "") {
  const errorHtml = errorMsg
    ? `<div class="error">${escapeHtml(errorMsg)}</div>`
    : "";

  const todayHtml = renderCardList(
    origin,
    todayItems,
    `Belum ada link yang dibuat untuk hari ini (${todayKey}).`
  );

  const archiveHtml = renderCardList(
    origin,
    archiveItems,
    "Belum ada link di riwayat arsip (maksimal 7 hari terakhir)."
  );

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OG Affiliate Link Generator</title>
  <meta name="theme-color" content="#f97316" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="OG Affiliate" />
  <link rel="manifest" href="/manifest.json" />
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <link rel="apple-touch-icon" href="/icon.svg" />
  <style>
    body { font-family: system-ui, sans-serif; max-width: 780px; margin: 2rem auto; padding: 0 1rem; background: #0f172a; color: #e2e8f0; }
    h1, h2 { color: #f8fafc; margin-top: 1.75rem; }
    .top-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; }
    .sub { color: #94a3b8; font-size: 0.9rem; }
    form { display: grid; gap: 0.9rem; background: #1e293b; padding: 1.25rem; border-radius: 10px; margin-top: 1rem; }
    label { display: grid; gap: 0.35rem; font-size: 0.9rem; color: #cbd5e1; }
    input { padding: 0.65rem 0.75rem; border-radius: 6px; border: 1px solid #334155; background: #0f172a; color: #f8fafc; font-size: 0.95rem; }
    button, .install-btn { padding: 0.75rem 1rem; border: 0; border-radius: 6px; background: #f97316; color: #fff; font-weight: 600; cursor: pointer; }
    button:hover, .install-btn:hover { background: #ea580c; }
    .install-btn { display: none; padding: 0.5rem 0.85rem; font-size: 0.88rem; }
    .error { background: #7f1d1d; color: #fecaca; padding: 0.75rem; border-radius: 6px; margin-top: 1rem; }
    .empty { color: #94a3b8; font-style: italic; }
    .card { background: #1e293b; border-radius: 10px; padding: 1rem; margin-top: 0.85rem; display: flex; gap: 1rem; align-items: flex-start; }
    .card img { width: 96px; height: 96px; object-fit: cover; border-radius: 8px; background: #0f172a; flex-shrink: 0; }
    .meta { display: grid; gap: 0.35rem; font-size: 0.9rem; min-width: 0; }
    .badge { display: inline-block; width: fit-content; background: #334155; color: #e2e8f0; font-size: 0.75rem; padding: 0.15rem 0.5rem; border-radius: 999px; }
    .url-box { word-break: break-all; background: #0f172a; padding: 0.45rem 0.6rem; border-radius: 6px; font-family: monospace; font-size: 0.85rem; color: #38bdf8; }
    a { color: #38bdf8; word-break: break-all; }
  </style>
</head>
<body>
  <div class="top-bar">
    <h1>OG Affiliate Link Generator</h1>
    <button type="button" id="installBtn" class="install-btn">Install App</button>
  </div>
  <p class="sub">Tanggal aktif (WIB): <strong>${escapeHtml(todayKey)}</strong> &bull; Daftar harian otomatis reset tiap ganti hari &bull; Link terhapus otomatis setelah 7 hari.</p>
  ${errorHtml}
  <form action="/create" method="post">
    <label>
      Link Affiliate Shopee
      <input type="url" name="affiliate_url" placeholder="https://s.shopee.co.id/..." required />
    </label>
    <label>
      URL Foto Publik (HTTPS)
      <input type="url" name="image_url" placeholder="https://.../foto-produk-bagus.jpg" required />
    </label>
    <button type="submit">Generate Link Preview</button>
  </form>

  <h2>Link Hari Ini (${escapeHtml(todayKey)})</h2>
  ${todayHtml}

  <h2>Riwayat Terarsip (7 Hari Terakhir)</h2>
  ${archiveHtml}

  <script>
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
      });
    }

    let deferredPrompt = null;
    const installBtn = document.getElementById("installBtn");

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPrompt = e;
      installBtn.style.display = "inline-block";
    });

    installBtn.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      installBtn.style.display = "none";
    });

    window.addEventListener("appinstalled", () => {
      installBtn.style.display = "none";
    });
  </script>
</body>
</html>`;
}

function renderPreviewPage(shareUrl, item) {
  const safeAffiliate = escapeHtml(item.affiliate_url);
  const safeImage = escapeHtml(item.image_url);
  const safeShare = escapeHtml(shareUrl);
  const jsAffiliate = JSON.stringify(item.affiliate_url);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Info" />
  <meta property="og:image" content="${safeImage}" />
  <meta property="og:url" content="${safeShare}" />
  <title>Info</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 520px; margin: 2.5rem auto; padding: 0 1rem; text-align: center; background: #0f172a; color: #f8fafc; }
    img { max-width: 100%; max-height: 360px; border-radius: 12px; margin-bottom: 1rem; object-fit: cover; }
    .btn { display: inline-block; margin-top: 0.75rem; padding: 0.8rem 1.35rem; background: #f97316; color: #fff; text-decoration: none; border-radius: 8px; font-weight: 600; }
  </style>
</head>
<body>
  <img src="${safeImage}" alt="Preview" />
  <div>
    <a class="btn" href="${safeAffiliate}">Lanjutkan</a>
  </div>
  <script>
    setTimeout(() => {
      window.location.href = ${jsAffiliate};
    }, 300);
  </script>
</body>
</html>`;
}

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#0f172a"/>
  <rect x="64" y="64" width="384" height="384" rx="76" fill="#f97316"/>
  <path d="M180 256a56 56 0 0 1 56-56h40v36h-40a20 20 0 0 0 0 40h40v36h-40a56 56 0 0 1-56-56zm152-56h-40v36h40a20 20 0 0 1 0 40h-40v36h40a56 56 0 0 0 0-112zm-96 56a18 18 0 0 1 18-18h0a18 18 0 0 1 18 18h0a18 18 0 0 1-18 18h0a18 18 0 0 1-18-18z" fill="#ffffff"/>
</svg>`;

const SERVICE_WORKER_JS = `const CACHE_NAME = "og-affiliate-assets-v1";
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;
    const origin = url.origin;
    const now = new Date();
    const todayKey = getDayKey(now);

    if (request.method === "GET" && pathname === "/manifest.json") {
      return new Response(
        JSON.stringify({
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
        }),
        {
          headers: {
            "content-type": "application/manifest+json; charset=utf-8",
            "cache-control": "public, max-age=86400",
          },
        }
      );
    }

    if (request.method === "GET" && pathname === "/icon.svg") {
      return new Response(ICON_SVG, {
        headers: {
          "content-type": "image/svg+xml; charset=utf-8",
          "cache-control": "public, max-age=86400",
        },
      });
    }

    if (request.method === "GET" && pathname === "/sw.js") {
      return new Response(SERVICE_WORKER_JS, {
        headers: {
          "content-type": "application/javascript; charset=utf-8",
          "service-worker-allowed": "/",
          "cache-control": "no-cache",
        },
      });
    }

    if (request.method === "GET" && pathname === "/") {
      const errorMsg = searchParams.get("error") || "";

      const todayRaw = await env.LINKS_KV.get(`_recent:${todayKey}`);
      const todaySlugs = todayRaw ? JSON.parse(todayRaw) : [];
      const todayItems = await loadItemsBySlugs(env, todaySlugs);

      const archiveRaw = await env.LINKS_KV.get("_archive");
      const archiveEntries = archiveRaw ? JSON.parse(archiveRaw) : [];
      const cutoffMs = now.getTime() - SEVEN_DAYS_MS;
      const validArchiveEntries = archiveEntries.filter(
        (entry) => new Date(entry.created_at).getTime() >= cutoffMs
      );
      const archiveSlugs = validArchiveEntries.map((entry) => entry.slug);
      const archiveItems = await loadItemsBySlugs(env, archiveSlugs);

      return new Response(
        renderIndexPage(origin, todayKey, todayItems, archiveItems, errorMsg),
        {
          headers: {
            "content-type": "text/html; charset=utf-8",
            "cache-control": "no-store",
          },
        }
      );
    }

    if (request.method === "POST" && pathname === "/create") {
      const formData = await request.formData();
      const affiliateUrl = String(formData.get("affiliate_url") || "").trim();
      const imageUrlInput = String(formData.get("image_url") || "").trim();

      if (!isValidHttpUrl(affiliateUrl)) {
        return Response.redirect(
          `${origin}/?error=${encodeURIComponent("Pastikan Link Affiliate diawali http(s)://")}`,
          303
        );
      }
      if (!isValidHttpUrl(imageUrlInput)) {
        return Response.redirect(
          `${origin}/?error=${encodeURIComponent("Pastikan URL Foto diawali http(s)://")}`,
          303
        );
      }

      const slug = randomSlug(6);
      const createdAt = now.toISOString();
      const record = {
        affiliate_url: affiliateUrl,
        image_url: imageUrlInput,
        created_at: createdAt,
      };

      // Otomatis terhapus dari KV setelah 7 hari (604800 detik)
      await env.LINKS_KV.put(`link:${slug}`, JSON.stringify(record), {
        expirationTtl: SEVEN_DAYS_SECONDS,
      });

      // Update daftar harian sesuai tanggal WIB
      const dailyKey = `_recent:${todayKey}`;
      const dailyRaw = await env.LINKS_KV.get(dailyKey);
      const dailySlugs = dailyRaw ? JSON.parse(dailyRaw) : [];
      const updatedDaily = [slug, ...dailySlugs.filter((s) => s !== slug)].slice(0, 30);
      await env.LINKS_KV.put(dailyKey, JSON.stringify(updatedDaily), {
        expirationTtl: SEVEN_DAYS_SECONDS,
      });

      // Update riwayat terarsip (7 hari terakhir)
      const archiveRaw = await env.LINKS_KV.get("_archive");
      const archiveEntries = archiveRaw ? JSON.parse(archiveRaw) : [];
      const cutoffMs = now.getTime() - SEVEN_DAYS_MS;
      const cleanedArchive = [
        { slug, created_at: createdAt },
        ...archiveEntries.filter(
          (entry) =>
            entry.slug !== slug && new Date(entry.created_at).getTime() >= cutoffMs
        ),
      ].slice(0, 100);
      await env.LINKS_KV.put("_archive", JSON.stringify(cleanedArchive));

      return Response.redirect(`${origin}/`, 303);
    }

    if (request.method === "GET" && pathname.startsWith("/p/")) {
      const slug = pathname.slice("/p/".length);
      const raw = await env.LINKS_KV.get(`link:${slug}`);
      if (!raw) {
        return new Response("<h1>Link tidak ditemukan atau sudah kedaluwarsa</h1>", {
          status: 404,
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      }
      const item = JSON.parse(raw);
      const shareUrl = `${origin}/p/${encodeURIComponent(slug)}`;
      return new Response(renderPreviewPage(shareUrl, item), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }

    return new Response("Not Found", { status: 404 });
  },
};

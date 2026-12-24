import { escapeHtml } from "../utils.js";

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
          <div class="url-row">
            <div class="url-box">${escapeHtml(shareUrl)}</div>
            <button type="button" class="copy-btn" data-copy="${escapeHtml(shareUrl)}">Copy</button>
          </div>
          <div>Target: <a href="${escapeHtml(item.affiliate_url)}" target="_blank" rel="noopener">${escapeHtml(item.affiliate_url)}</a></div>
        </div>
      </div>`;
    })
    .join("\n");
}

export function renderIndexPage(origin, todayKey, todayItems, archiveItems, errorMsg = "") {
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
  <link rel="apple-touch-icon" sizes="180x180" href="/icon-192.png" />
  <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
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
    .meta { display: grid; gap: 0.35rem; font-size: 0.9rem; min-width: 0; flex: 1; }
    .badge { display: inline-block; width: fit-content; background: #334155; color: #e2e8f0; font-size: 0.75rem; padding: 0.15rem 0.5rem; border-radius: 999px; }
    .url-row { display: flex; gap: 0.5rem; align-items: center; }
    .url-box { flex: 1; min-width: 0; word-break: break-all; background: #0f172a; padding: 0.45rem 0.6rem; border-radius: 6px; font-family: monospace; font-size: 0.85rem; color: #38bdf8; }
    .copy-btn { padding: 0.45rem 0.75rem; font-size: 0.82rem; background: #334155; color: #f8fafc; flex-shrink: 0; }
    .copy-btn:hover { background: #475569; }
    .copy-btn.copied { background: #16a34a; color: #fff; }
    a { color: #38bdf8; word-break: break-all; }
    .toast {
      position: fixed;
      left: 50%;
      bottom: 1.25rem;
      transform: translate(-50%, 16px);
      background: #0f172a;
      color: #f8fafc;
      border: 1px solid #334155;
      padding: 0.65rem 1rem;
      border-radius: 999px;
      font-size: 0.88rem;
      font-weight: 500;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.18s ease, transform 0.18s ease;
      z-index: 9999;
    }
    .toast.show {
      opacity: 1;
      transform: translate(-50%, 0);
    }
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

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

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

    const toastEl = document.getElementById("toast");
    let toastTimer = null;

    function showToast(message) {
      if (!toastEl) return;
      toastEl.textContent = message;
      toastEl.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toastEl.classList.remove("show");
      }, 2000);
    }

    async function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    }

    document.addEventListener("click", async (e) => {
      const btn = e.target.closest(".copy-btn");
      if (!btn) return;
      const text = btn.getAttribute("data-copy") || "";
      if (!text) return;

      try {
        const ok = await copyText(text);
        if (!ok) throw new Error("copy failed");
        const prevText = btn.textContent;
        btn.textContent = "Copied!";
        btn.classList.add("copied");
        showToast("Share URL disalin ke clipboard");
        setTimeout(() => {
          btn.textContent = prevText || "Copy";
          btn.classList.remove("copied");
        }, 1500);
      } catch {
        showToast("Gagal menyalin URL");
      }
    });
  </script>
</body>
</html>`;
}

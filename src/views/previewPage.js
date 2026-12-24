import { escapeHtml } from "../utils.js";

export function renderPreviewPage(shareUrl, item) {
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
    :root {
      color-scheme: dark;
      --bg: #0f172a;
      --card: #1e293b;
      --border: #334155;
      --text: #f8fafc;
      --muted: #94a3b8;
      --accent: #f97316;
      --accent-hover: #ea580c;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: clamp(1rem, 4vw, 2rem);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: radial-gradient(circle at top, #1e293b 0%, var(--bg) 62%);
      color: var(--text);
    }

    .preview-card {
      width: 100%;
      max-width: 440px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: clamp(0.9rem, 3vw, 1.25rem);
      box-shadow: 0 20px 45px rgba(2, 6, 23, 0.55);
      display: grid;
      gap: 1rem;
    }

    .media-frame {
      width: 100%;
      aspect-ratio: 4 / 3;
      border-radius: 12px;
      overflow: hidden;
      background: var(--bg);
      border: 1px solid rgba(148, 163, 184, 0.16);
    }

    .media-frame img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }

    .actions {
      display: grid;
      gap: 0.6rem;
    }

    .btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      min-height: 48px;
      padding: 0.85rem 1.25rem;
      border-radius: 11px;
      background: var(--accent);
      color: #ffffff;
      font-size: 1rem;
      font-weight: 600;
      text-decoration: none;
      transition: background-color 0.15s ease, transform 0.12s ease;
    }

    .btn:hover {
      background: var(--accent-hover);
    }

    .btn:active {
      transform: scale(0.99);
    }

    .btn:focus-visible {
      outline: 3px solid rgba(249, 115, 22, 0.45);
      outline-offset: 2px;
    }

    .hint {
      margin: 0;
      text-align: center;
      font-size: 0.82rem;
      color: var(--muted);
    }

    @media (max-width: 380px) {
      .preview-card {
        border-radius: 14px;
      }
      .media-frame {
        aspect-ratio: 1 / 1;
      }
    }
  </style>
</head>
<body>
  <main class="preview-card" aria-label="Preview Produk">
    <div class="media-frame">
      <img src="${safeImage}" alt="Preview" />
    </div>
    <div class="actions">
      <a class="btn" href="${safeAffiliate}" rel="noopener">Lanjutkan</a>
      <p class="hint">Mengalihkan otomatis...</p>
    </div>
  </main>
  <script>
    setTimeout(() => {
      window.location.href = ${jsAffiliate};
    }, 300);
  </script>
</body>
</html>`;
}

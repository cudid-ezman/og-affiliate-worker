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

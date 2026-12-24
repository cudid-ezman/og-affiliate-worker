import { ICON_SVG, SERVICE_WORKER_JS, createAppIconPng, manifestJson } from "./pwa.js";
import {
  SEVEN_DAYS_SECONDS,
  filterArchiveEntries,
  getDayKey,
  isValidHttpUrl,
  loadItemsBySlugs,
  randomSlug,
} from "./utils.js";
import { renderIndexPage } from "./views/indexPage.js";
import { renderPreviewPage } from "./views/previewPage.js";

const ICON_192_PNG = createAppIconPng(192);
const ICON_512_PNG = createAppIconPng(512);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;
    const origin = url.origin;
    const now = new Date();
    const todayKey = getDayKey(now);

    if (request.method === "GET" && pathname === "/manifest.json") {
      return new Response(manifestJson(), {
        headers: {
          "content-type": "application/manifest+json; charset=utf-8",
          "cache-control": "public, max-age=86400",
        },
      });
    }

    if (request.method === "GET" && pathname === "/icon.svg") {
      return new Response(ICON_SVG, {
        headers: {
          "content-type": "image/svg+xml; charset=utf-8",
          "cache-control": "public, max-age=86400",
        },
      });
    }

    if (request.method === "GET" && pathname === "/icon-192.png") {
      return new Response(ICON_192_PNG, {
        headers: {
          "content-type": "image/png",
          "cache-control": "public, max-age=86400",
        },
      });
    }

    if (request.method === "GET" && pathname === "/icon-512.png") {
      return new Response(ICON_512_PNG, {
        headers: {
          "content-type": "image/png",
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
      const validArchiveEntries = filterArchiveEntries(archiveEntries, now.getTime());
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

      await env.LINKS_KV.put(`link:${slug}`, JSON.stringify(record), {
        expirationTtl: SEVEN_DAYS_SECONDS,
      });

      const dailyKey = `_recent:${todayKey}`;
      const dailyRaw = await env.LINKS_KV.get(dailyKey);
      const dailySlugs = dailyRaw ? JSON.parse(dailyRaw) : [];
      const updatedDaily = [slug, ...dailySlugs.filter((s) => s !== slug)].slice(0, 30);
      await env.LINKS_KV.put(dailyKey, JSON.stringify(updatedDaily), {
        expirationTtl: SEVEN_DAYS_SECONDS,
      });

      const archiveRaw = await env.LINKS_KV.get("_archive");
      const archiveEntries = archiveRaw ? JSON.parse(archiveRaw) : [];
      const cleanedArchive = [
        { slug, created_at: createdAt },
        ...filterArchiveEntries(archiveEntries, now.getTime()).filter(
          (entry) => entry.slug !== slug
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

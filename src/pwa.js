export const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#0f172a"/>
  <rect x="64" y="64" width="384" height="384" rx="76" fill="#f97316"/>
  <path d="M180 256a56 56 0 0 1 56-56h40v36h-40a20 20 0 0 0 0 40h40v36h-40a56 56 0 0 1-56-56zm152-56h-40v36h40a20 20 0 0 1 0 40h-40v36h40a56 56 0 0 0 0-112zm-96 56a18 18 0 0 1 18-18h0a18 18 0 0 1 18 18h0a18 18 0 0 1-18 18h0a18 18 0 0 1-18-18z" fill="#ffffff"/>
</svg>`;

export const SERVICE_WORKER_JS = `const CACHE_NAME = "og-affiliate-assets-v2";
const ASSETS = ["/manifest.json", "/icon.svg", "/icon-192.png", "/icon-512.png"];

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

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes) {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function zlibStore(raw) {
  const maxBlock = 65535;
  const blocks = Math.max(1, Math.ceil(raw.length / maxBlock));
  const out = new Uint8Array(2 + raw.length + blocks * 5 + 4);
  let pos = 0;

  // Zlib header (CMF/FLG for deflate, no dict)
  out[pos++] = 0x78;
  out[pos++] = 0x01;

  let offset = 0;
  while (offset < raw.length || pos === 2) {
    const len = Math.min(maxBlock, raw.length - offset);
    const isFinal = offset + len >= raw.length;
    out[pos++] = isFinal ? 0x01 : 0x00;
    out[pos++] = len & 0xff;
    out[pos++] = (len >>> 8) & 0xff;
    out[pos++] = ~len & 0xff;
    out[pos++] = (~len >>> 8) & 0xff;
    out.set(raw.subarray(offset, offset + len), pos);
    pos += len;
    offset += len;
  }

  const sum = adler32(raw);
  out[pos++] = (sum >>> 24) & 0xff;
  out[pos++] = (sum >>> 16) & 0xff;
  out[pos++] = (sum >>> 8) & 0xff;
  out[pos++] = sum & 0xff;
  return out.subarray(0, pos);
}

function makeChunk(type, data) {
  const typeBytes = new TextEncoder().encode(type);
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  chunk.set(typeBytes, 4);
  chunk.set(data, 8);
  const crcInput = chunk.subarray(4, 8 + data.length);
  view.setUint32(8 + data.length, crc32(crcInput), false);
  return chunk;
}

function encodePngRgba(width, height, rgba) {
  const stride = width * 4;
  const raw = new Uint8Array(height * (1 + stride));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + stride);
    raw[rowStart] = 0; // filter type 0 (None)
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), rowStart + 1);
  }

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlibStore(raw);
  const chunks = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND", new Uint8Array(0)),
  ];

  const total = chunks.reduce((acc, c) => acc + c.length, 0);
  const png = new Uint8Array(total);
  let p = 0;
  for (const c of chunks) {
    png.set(c, p);
    p += c.length;
  }
  return png;
}

function inRoundedRect(x, y, left, top, width, height, radius) {
  const right = left + width;
  const bottom = top + height;
  if (x < left || x >= right || y < top || y >= bottom) return false;
  const r = Math.min(radius, width / 2, height / 2);
  const cx = x < left + r ? left + r : x > right - r ? right - r : x;
  const cy = y < top + r ? top + r : y > bottom - r ? bottom - r : y;
  if ((x < left + r || x > right - r) && (y < top + r || y > bottom - r)) {
    const dx = x - cx;
    const dy = y - cy;
    return dx * dx + dy * dy <= r * r;
  }
  return true;
}

function inCapsule(px, py, x1, y1, x2, y2, radius) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = px - x1;
  const wy = py - y1;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
  const dx = px - (x1 + t * vx);
  const dy = py - (y1 + t * vy);
  return dx * dx + dy * dy <= radius * radius;
}

export function createAppIconPng(size = 192) {
  const rgba = new Uint8Array(size * size * 4);
  const bg = [15, 23, 42, 255];      // #0f172a
  const accent = [249, 115, 22, 255]; // #f97316
  const fg = [255, 255, 255, 255];    // #ffffff

  const pad = size * 0.125;
  const boxSize = size - pad * 2;
  const boxRadius = size * 0.16;
  const barThickness = size * 0.068;
  const midY = size * 0.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = bg;
      if (inRoundedRect(x, y, pad, pad, boxSize, boxSize, boxRadius)) {
        color = accent;
      }

      const isLeftBar = inCapsule(x, y, size * 0.34, size * 0.36, size * 0.34, size * 0.64, barThickness);
      const isRightBar = inCapsule(x, y, size * 0.66, size * 0.36, size * 0.66, size * 0.64, barThickness);
      const isBridge = inCapsule(x, y, size * 0.36, midY, size * 0.64, midY, barThickness * 0.62);
      if (isLeftBar || isRightBar || isBridge) {
        color = fg;
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = color[0];
      rgba[idx + 1] = color[1];
      rgba[idx + 2] = color[2];
      rgba[idx + 3] = color[3];
    }
  }

  return encodePngRgba(size, size, rgba);
}

export function manifestJson() {
  return JSON.stringify({
    name: "OG Affiliate Link Generator",
    short_name: "OG Affiliate",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0f172a",
    theme_color: "#f97316",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  });
}

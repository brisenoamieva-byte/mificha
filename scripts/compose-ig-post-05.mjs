/**
 * Instagram feed post 05 — engagement (comenta la generación).
 * Uso: node scripts/compose-ig-post-05.mjs
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "public", "marketing", "instagram");
const SIZE = 2160;
const FINAL = 1080;
const MINT = "#34D399";
const WHITE = "#FFFFFF";

const bgCandidates = [
  path.join(
    "C:",
    "Users",
    "brise",
    ".grok",
    "agent-host-daemon",
    "projects",
    "D-mificha-mificha",
    "assets",
    "mificha-ig-post-05-bg-src.jpg",
  ),
  path.join(outDir, "mificha-ig-post-05-bg-src.jpg"),
  path.join(outDir, "mificha-stadium-ai.jpg"),
];

const logoPath = path.join(
  root,
  "docs",
  "brand",
  "kit",
  "01-escudo",
  "mificha-escudo-2048.png",
);
const logoFallback = path.join(root, "public", "brand", "mificha-icon.png");

function findBg() {
  for (const p of bgCandidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No background found for post 05");
}

async function coverCrop(input, size) {
  const meta = await sharp(input).metadata();
  const scale = Math.max(size / meta.width, size / meta.height);
  const nw = Math.round(meta.width * scale);
  const nh = Math.round(meta.height * scale);
  const left = Math.max(0, Math.floor((nw - size) / 2 - size * 0.06));
  const top = Math.max(0, Math.floor((nh - size) / 2 - size * 0.02));
  return sharp(input)
    .resize(nw, nh, { kernel: sharp.kernel.lanczos3 })
    .extract({ left, top, width: size, height: size })
    .modulate({ brightness: 0.92, saturation: 1.05 })
    .png()
    .toBuffer();
}

function textOverlaySvg() {
  // Chips de generación: ancla visual para el comentario
  const years = ["2011", "2012", "2013", "2014+"];
  const chipW = 220;
  const chipH = 88;
  const chipGap = 28;
  const chipsTotal = years.length * chipW + (years.length - 1) * chipGap;
  const chipsX = 120;
  const chipsY = 1180;

  const chips = years
    .map((y, i) => {
      const x = chipsX + i * (chipW + chipGap);
      return `
      <rect x="${x}" y="${chipsY}" width="${chipW}" height="${chipH}" rx="44"
        fill="rgba(7,17,31,0.55)" stroke="rgba(255,255,255,0.28)" stroke-width="3"/>
      <text x="${x + chipW / 2}" y="${chipsY + 58}" text-anchor="middle"
        font-family="Segoe UI, Arial, Helvetica, sans-serif"
        font-size="40" font-weight="700" fill="${WHITE}">${y}</text>`;
    })
    .join("");

  return Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">
  <defs>
    <linearGradient id="veil" x1="0" y1="0" x2="0.65" y2="1">
      <stop offset="0%" stop-color="#07111F" stop-opacity="0.72"/>
      <stop offset="48%" stop-color="#07111F" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#07111F" stop-opacity="0.08"/>
    </linearGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#veil)"/>

  <g font-family="Segoe UI, Arial, Helvetica, sans-serif" fill="${WHITE}">
    <text x="120" y="260" font-size="52" font-weight="700" letter-spacing="4"
      fill="${MINT}">PAPÁS Y MAMÁS</text>

    <text x="120" y="430" font-size="108" font-weight="800">¿De qué generación</text>
    <text x="120" y="560" font-size="108" font-weight="800">es tu crack?</text>

    <text x="120" y="720" font-size="54" font-weight="600" opacity="0.92">
      Comenta el año abajo
    </text>
    <text x="120" y="800" font-size="54" font-weight="600" fill="${MINT}">
      👇 y etiqueta a otro papá
    </text>
  </g>

  <rect x="120" y="860" width="220" height="10" rx="4" fill="${MINT}"/>

  ${chips}
  <!-- spacer note for layout width ${chipsTotal} -->
</svg>`);
}

async function whiteLogo(sizePx) {
  const src = fs.existsSync(logoPath) ? logoPath : logoFallback;
  const logoRaw = await sharp(src)
    .resize(sizePx, sizePx, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data, info } = logoRaw;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 20) continue;
    const isGreen = g > 120 && g > r + 25 && g > b + 15;
    if (isGreen) {
      data[i] = 52;
      data[i + 1] = 211;
      data[i + 2] = 153;
    } else {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
    }
  }
  return sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
}

async function main() {
  const bg = findBg();
  console.log("bg", bg);

  const photo = await coverCrop(bg, SIZE);
  const overlay = await sharp(textOverlaySvg()).png().toBuffer();
  const logoH = Math.round(SIZE * 0.055);
  const logo = await whiteLogo(logoH);

  const wordmark = Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="460" height="${logoH}">
  <text y="${Math.round(logoH * 0.74)}" font-family="Segoe UI, Arial, Helvetica, sans-serif"
    font-size="${Math.round(logoH * 0.7)}" fill="${WHITE}">
    <tspan font-weight="400">Mi</tspan><tspan font-weight="700">Ficha</tspan>
  </text>
</svg>`);
  const wordmarkPng = await sharp(wordmark).png().toBuffer();
  const wordMeta = await sharp(wordmarkPng).metadata();

  const brandLeft = 120;
  const brandTop = SIZE - Math.round(SIZE * 0.085) - logo.info.height;
  const gap = 22;

  const hiRes = await sharp(photo)
    .composite([
      { input: overlay, left: 0, top: 0 },
      { input: logo.data, left: brandLeft, top: brandTop },
      {
        input: wordmarkPng,
        left: brandLeft + logo.info.width + gap,
        top:
          brandTop +
          Math.round((logo.info.height - (wordMeta.height ?? logoH)) / 2),
      },
    ])
    .png()
    .toBuffer();

  fs.mkdirSync(outDir, { recursive: true });
  const bgKeep = path.join(outDir, "mificha-ig-post-05-bg-src.jpg");
  if (bg !== bgKeep) fs.copyFileSync(bg, bgKeep);

  const captionPath = path.join(outDir, "mificha-ig-post-05-caption.txt");
  fs.writeFileSync(
    captionPath,
    [
      "¿De qué generación es tu crack? 👇",
      "",
      "Comenta el año (2011, 2012, 2013…) y etiqueta a otro papá del equipo.",
      "Entre más fichas del plantel, mejor se ve su ciudad en Explorar.",
      "",
      "Ármate la ficha gratis en mificha.mx",
      "Foto + posición + categoría en un solo lugar. Lista para mandar al DT o subir a tu historia.",
      "",
      "—",
      "MiFicha · Gratis para familias y academias",
      "",
      "#MiFicha #FutbolFormativo #FutbolKids #PapásDelFutbol #AcademiaDeFutbol #Generación2012 #Mexico",
      "",
    ].join("\n"),
    "utf8",
  );

  const files = [
    [
      "mificha-ig-post-05-generacion.jpg",
      await sharp(hiRes)
        .resize(FINAL, FINAL, { kernel: sharp.kernel.lanczos3 })
        .jpeg({ quality: 98, mozjpeg: true, chromaSubsampling: "4:4:4" })
        .toBuffer(),
    ],
    [
      "mificha-ig-post-05-generacion.png",
      await sharp(hiRes)
        .resize(FINAL, FINAL, { kernel: sharp.kernel.lanczos3 })
        .png({ compressionLevel: 6 })
        .toBuffer(),
    ],
    [
      "mificha-ig-post-05-generacion-2160.jpg",
      await sharp(hiRes)
        .jpeg({ quality: 98, mozjpeg: true, chromaSubsampling: "4:4:4" })
        .toBuffer(),
    ],
  ];

  for (const [name, buf] of files) {
    const out = path.join(outDir, name);
    fs.writeFileSync(out, buf);
    console.log("Wrote", out, buf.length);
  }
  console.log("Caption", captionPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

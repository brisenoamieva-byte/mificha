import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildOgTutorSharePayload,
  type OgTutorSharePayload,
} from "@/lib/og-tutor-share";
import {
  listTutorMaterials,
  listTutorSeasons,
  type TutorChild,
} from "@/lib/tutor-family";

export type TutorSharePhotoVariant = "og" | "story";

const PHOTO_SIZES: Record<
  TutorSharePhotoVariant,
  { width: number; height: number }
> = {
  /** Panel derecho del OG 1200×630 (2×). */
  og: { width: 840, height: 1260 },
  /**
   * Tarjeta 4:5 dentro de la historia 9:16.
   * Evita full-bleed 9:16 que destroza fotos de cancha landscape.
   */
  story: { width: 1080, height: 1350 },
};

type CropBox = { left: number; top: number; width: number; height: number };

/** Portada del tutor (signed URL cruda). Solo servidor. */
export async function resolveTutorOgCoverPhotoUrl(
  admin: SupabaseClient,
  child: TutorChild,
) {
  try {
    const materials = await listTutorMaterials(admin, child);
    const cover =
      materials.find((row) => row.kind === "photo" && row.is_cover && row.url) ||
      materials.find((row) => row.kind === "photo" && row.url);
    return cover?.url ?? null;
  } catch {
    return null;
  }
}

function portraitWindow(
  srcW: number,
  srcH: number,
  ratio: number,
): { cropW: number; cropH: number } {
  if (srcW / srcH >= ratio) {
    const cropH = srcH;
    const cropW = Math.min(srcW, Math.round(srcH * ratio));
    return { cropW, cropH };
  }
  const cropW = srcW;
  const cropH = Math.min(srcH, Math.round(srcW / ratio));
  return { cropW, cropH };
}

function uniqueSorted(values: number[]) {
  return [...new Set(values.map((v) => Math.max(0, Math.round(v))))].sort(
    (a, b) => a - b,
  );
}

/** Ventanas candidatas: izquierda / centro / derecha × arriba / un poco más abajo. */
function candidateBoxes(
  srcW: number,
  srcH: number,
  cropW: number,
  cropH: number,
): CropBox[] {
  const maxL = Math.max(0, srcW - cropW);
  const maxT = Math.max(0, srcH - cropH);
  const xs =
    maxL === 0
      ? [0]
      : uniqueSorted([0, maxL * 0.25, maxL * 0.5, maxL * 0.75, maxL]);
  const ys =
    maxT === 0 ? [0] : uniqueSorted([0, maxT * 0.12, maxT * 0.28, maxT * 0.45]);

  const boxes: CropBox[] = [];
  for (const left of xs) {
    for (const top of ys) {
      boxes.push({
        left: Math.min(left, maxL),
        top: Math.min(top, maxT),
        width: cropW,
        height: cropH,
      });
    }
  }
  return boxes;
}

/**
 * Score alto = más “sujeto” (detalle / contraste), penaliza pasto vacío uniforme.
 * Usa un thumbnail pequeño para ir rápido en Vercel.
 */
async function scoreCropBox(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sharp: any,
  input: Buffer,
  box: CropBox,
): Promise<number> {
  const { data, info } = await sharp(input)
    .extract(box)
    .resize(40, 50, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const channels = info.channels as number;
  const pixels = data.length / channels;
  let sum = 0;
  let sumSq = 0;
  let edge = 0;
  let greenish = 0;

  for (let i = 0; i < data.length; i += channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    sum += y;
    sumSq += y * y;
    if (g > r + 18 && g > b + 12) greenish += 1;
  }

  // Gradiente horizontal simple (detalle / persona vs cielo/pasto plano).
  for (let row = 0; row < info.height; row += 1) {
    for (let col = 1; col < info.width; col += 1) {
      const i = (row * info.width + col) * channels;
      const j = i - channels;
      const y1 = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const y0 = 0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2];
      edge += Math.abs(y1 - y0);
    }
  }

  const mean = sum / pixels;
  const variance = Math.max(0, sumSq / pixels - mean * mean);
  const greenRatio = greenish / pixels;
  const edgeScore = edge / pixels;

  // Prioriza detalle; castiga campos verdes uniformes.
  return variance * 1.2 + edgeScore * 8 - greenRatio * 90;
}

async function pickBestPortraitCrop(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sharp: any,
  input: Buffer,
  outW: number,
  outH: number,
): Promise<Buffer> {
  const meta = await sharp(input).metadata();
  const srcW = meta.width ?? outW;
  const srcH = meta.height ?? outH;
  const ratio = outW / outH;
  const { cropW, cropH } = portraitWindow(srcW, srcH, ratio);
  const boxes = candidateBoxes(srcW, srcH, cropW, cropH);

  let best = boxes[0];
  let bestScore = -Infinity;

  for (const box of boxes) {
    try {
      const score = await scoreCropBox(sharp, input, box);
      // Ligero bias a ventanas más arriba (caras).
      const topBias = 1 - (box.top / Math.max(1, srcH - cropH)) * 0.08;
      const adjusted = score * topBias;
      if (adjusted > bestScore) {
        bestScore = adjusted;
        best = box;
      }
    } catch {
      /* candidato inválido */
    }
  }

  return sharp(input)
    .extract(best)
    .resize(outW, outH, { fit: "fill" })
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
}

/**
 * next/og ignora EXIF: fotos de celular salen de lado.
 * Recorte a ratio final eligiendo la mejor ventana (izq/centro/der × arriba).
 * El buffer ya sale al tamaño del slot: no volver a cropear en ImageResponse.
 */
export async function orientPhotoForOg(
  photoUrl: string,
  variant: TutorSharePhotoVariant = "og",
): Promise<string | null> {
  try {
    const sharpMod = await import("sharp").catch(() => null);
    if (!sharpMod?.default) return null;
    const sharp = sharpMod.default;
    const res = await fetch(photoUrl);
    if (!res.ok) return null;
    const input = Buffer.from(await res.arrayBuffer());
    const { width, height } = PHOTO_SIZES[variant];

    const rotated = await sharp(input).rotate().toBuffer();

    try {
      const cropped = await pickBestPortraitCrop(sharp, rotated, width, height);
      return `data:image/jpeg;base64,${cropped.toString("base64")}`;
    } catch {
      // Fallback: north cover (cara/arriba) si el scoring falla.
      const fallback = await sharp(rotated)
        .resize(width, height, { fit: "cover", position: "north" })
        .jpeg({ quality: 86, mozjpeg: true })
        .toBuffer();
      return `data:image/jpeg;base64,${fallback.toString("base64")}`;
    }
  } catch {
    return null;
  }
}

export async function buildOgTutorSharePayloadWithPhoto(
  admin: SupabaseClient,
  child: TutorChild,
  variant: TutorSharePhotoVariant = "og",
): Promise<OgTutorSharePayload> {
  let seasons: Awaited<ReturnType<typeof listTutorSeasons>> = [];
  try {
    seasons = await listTutorSeasons(admin, child);
  } catch {
    seasons = [];
  }
  const base = buildOgTutorSharePayload(child, seasons);
  const rawUrl = await resolveTutorOgCoverPhotoUrl(admin, child);
  if (!rawUrl) return base;
  const photoUrl = (await orientPhotoForOg(rawUrl, variant)) || null;
  // Sin crop confiable no usamos URL cruda (EXIF/encuadre rompen en next/og).
  return { ...base, photoUrl };
}

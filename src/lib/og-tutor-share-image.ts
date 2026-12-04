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
   * No forzar 9:16 full-bleed: en fotos de cancha (landscape) corta al niño.
   */
  story: { width: 1080, height: 1350 },
};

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

/**
 * next/og ignora EXIF: fotos de celular salen de lado.
 * Recorta al ratio final con prioridad de atención (cara) y fallbacks.
 * El PNG/JPG ya sale al tamaño del slot: no volver a cropear en ImageResponse.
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

    // En historia: north primero (cara/arriba). "attention" a veces se clava en el arco.
    const positions =
      variant === "story"
        ? (["north", "attention", "entropy", "centre"] as const)
        : (["attention", "entropy", "north", "centre"] as const);
    let lastError: unknown = null;

    for (const position of positions) {
      try {
        const oriented = await sharp(input)
          .rotate()
          .resize(width, height, { fit: "cover", position })
          .jpeg({ quality: 86, mozjpeg: true })
          .toBuffer();
        return `data:image/jpeg;base64,${oriented.toString("base64")}`;
      } catch (error) {
        lastError = error;
      }
    }

    if (lastError) throw lastError;
    return null;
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
  // Sin sharp/crop no usamos la URL cruda: next/og suele romper EXIF y el encuadre.
  return { ...base, photoUrl };
}

/**
 * Helpers para file inputs en iPhone / Android.
 *
 * - FileList es "live": si limpias input.value antes de copiar, queda vacío.
 * - `display:none` / `.hidden` + input.click() falla en Chrome Android.
 * - En iOS, `accept` con JPEG primero hace que HEIC se convierta a JPEG.
 */

/** JPEG primero: iPhone convierte HEIC → JPEG. Android sigue eligiendo JPG/PNG. */
export const MOBILE_PHOTO_ACCEPT =
  "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

export const MOBILE_VIDEO_ACCEPT =
  "video/mp4,video/quicktime,video/webm,video/*,.mp4,.mov,.webm";

/** Clase segura para inputs disparados con ref.click() (no usar `hidden`). */
export const MOBILE_FILE_INPUT_CLASS =
  "absolute h-px w-px overflow-hidden whitespace-nowrap border-0 p-0 opacity-0";

/** Overlay táctil: el dedo cae sobre el input (mejor en Android/iOS). */
export const MOBILE_FILE_OVERLAY_CLASS =
  "absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed";

/** Lado largo máx. para fotos de ficha (móvil / Explorar). */
const TUTOR_PHOTO_MAX_EDGE = 1600;
/** Calidad JPEG tras redimensionar. */
const TUTOR_PHOTO_JPEG_QUALITY = 0.82;
/** Si queda más grande, reintentar con calidad más baja. */
const TUTOR_PHOTO_TARGET_BYTES = 900_000;

/** Copia archivos y limpia el input (evita FileList vacío). */
export function readFilesFromInput(input: HTMLInputElement | null): File[] {
  if (!input) return [];
  const files = Array.from(input.files ?? []);
  input.value = "";
  return files;
}

export function readFirstFileFromInput(input: HTMLInputElement | null): File | null {
  return readFilesFromInput(input)[0] ?? null;
}

function isHeicLike(file: File) {
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  return (
    type === "image/heic" ||
    type === "image/heif" ||
    type.includes("heic") ||
    type.includes("heif") ||
    name.endsWith(".heic") ||
    name.endsWith(".heif")
  );
}

async function canvasToJpegFile(
  source: CanvasImageSource,
  width: number,
  height: number,
  baseName: string,
  quality: number,
): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(source, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  if (!blob || blob.size <= 0) throw new Error("empty");
  return new File([blob], `${baseName}.jpg`, {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}

async function resizePhotoFile(file: File): Promise<File> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") {
    return file;
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }

  const maxEdge = Math.max(bitmap.width, bitmap.height);
  const needsResize = maxEdge > TUTOR_PHOTO_MAX_EDGE;
  const needsCompress = file.size > TUTOR_PHOTO_TARGET_BYTES || isHeicLike(file);
  if (!needsResize && !needsCompress && file.type === "image/jpeg") {
    bitmap.close();
    return file;
  }

  const scale = needsResize ? TUTOR_PHOTO_MAX_EDGE / maxEdge : 1;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const base = file.name.replace(/\.[^.]+$/i, "") || "foto";

  try {
    let quality = TUTOR_PHOTO_JPEG_QUALITY;
    let out = await canvasToJpegFile(bitmap, width, height, base, quality);
    if (out.size > TUTOR_PHOTO_TARGET_BYTES) {
      quality = 0.72;
      out = await canvasToJpegFile(bitmap, width, height, base, quality);
    }
    if (out.size > TUTOR_PHOTO_TARGET_BYTES) {
      quality = 0.62;
      out = await canvasToJpegFile(bitmap, width, height, base, quality);
    }
    bitmap.close();
    // Solo reemplazar si realmente bajamos peso o convertimos formato.
    if (out.size < file.size * 0.95 || file.type !== "image/jpeg") {
      return out;
    }
    return out.size < file.size ? out : file;
  } catch {
    bitmap.close();
    return file;
  }
}

/**
 * Normaliza foto móvil: HEIC→JPEG + downscale para que la ficha cargue rápido.
 */
export async function normalizeMobilePhoto(file: File): Promise<File> {
  if (isHeicLike(file)) {
    if (typeof createImageBitmap !== "function" || typeof document === "undefined") {
      throw new Error(
        "Esa foto está en HEIC. En iPhone: Ajustes → Cámara → Formatos → Más compatible, o vuelve a elegirla (debe convertirse a JPG).",
      );
    }
    try {
      return await resizePhotoFile(file);
    } catch {
      throw new Error(
        "No se pudo usar esa foto HEIC. En iPhone elige de Fotos (no Archivos) o activa «Más compatible» en Cámara.",
      );
    }
  }

  return resizePhotoFile(file);
}

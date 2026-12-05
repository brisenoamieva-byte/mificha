import { readFile } from "node:fs/promises";
import path from "node:path";
import { BRAND_ICON } from "@/lib/brand";

const pngCache = new Map<string, string>();

/** PNG bajo /public como data URL para next/og. */
export async function loadOgPublicPngSrc(publicPath: string): Promise<string> {
  const relative = publicPath.replace(/^\//, "");
  const cached = pngCache.get(relative);
  if (cached) return cached;
  const filePath = path.join(process.cwd(), "public", relative);
  const buf = await readFile(filePath);
  const src = `data:image/png;base64,${buf.toString("base64")}`;
  pngCache.set(relative, src);
  return src;
}

/** Escudo MiFicha como data URL para next/og (ImageResponse). */
export async function loadOgBrandIconSrc(): Promise<string> {
  return loadOgPublicPngSrc(BRAND_ICON);
}

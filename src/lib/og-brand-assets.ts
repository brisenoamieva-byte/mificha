import { readFile } from "node:fs/promises";
import path from "node:path";
import { BRAND_ICON } from "@/lib/brand";

let cachedIconSrc: string | null = null;

/** Escudo MiFicha como data URL para next/og (ImageResponse). */
export async function loadOgBrandIconSrc(): Promise<string> {
  if (cachedIconSrc) return cachedIconSrc;
  const filePath = path.join(
    process.cwd(),
    "public",
    BRAND_ICON.replace(/^\//, ""),
  );
  const buf = await readFile(filePath);
  cachedIconSrc = `data:image/png;base64,${buf.toString("base64")}`;
  return cachedIconSrc;
}

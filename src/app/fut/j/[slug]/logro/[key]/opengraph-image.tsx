import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { buildOgAchievementSharePayload } from "@/lib/og-achievement-share";
import { getAchievementDefinition } from "@/lib/player-achievements";
import { fetchPublicPlayerBySlug } from "@/lib/public-player";

export const alt = "Insignia verificada MiFicha";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function BrandMark() {
  return (
    <span style={{ display: "flex", fontSize: 24 }}>
      <span style={{ fontWeight: 400 }}>Mi</span>
      <span style={{ fontWeight: 700 }}>Ficha</span>
    </span>
  );
}

function fallbackImage(message: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 64,
          background: "linear-gradient(135deg, #0a1628 0%, #1B4F8C 100%)",
          color: "white",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <BrandMark />
        <p style={{ fontSize: 28, marginTop: 16, opacity: 0.75 }}>{message}</p>
      </div>
    ),
    { ...size },
  );
}

async function loadPublicPngDataUrl(publicPath: string) {
  const relative = publicPath.replace(/^\//, "");
  const bytes = await readFile(join(process.cwd(), "public", relative));
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string; key: string }>;
}) {
  try {
    const { slug, key } = await params;
    const achievement = getAchievementDefinition(key);

    if (!achievement) {
      return fallbackImage("Logro no disponible");
    }

    const data = await fetchPublicPlayerBySlug(slug, { skipMediaSigning: true });
    if (!data) {
      return fallbackImage("Ficha no disponible");
    }

    const payload = buildOgAchievementSharePayload(data, key);
    if (!payload) {
      return fallbackImage("Logro no disponible");
    }

    const medalSrc = payload.medalPublicPath
      ? await loadPublicPngDataUrl(payload.medalPublicPath)
      : null;

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: 56,
            background:
              "linear-gradient(135deg, #0a1628 0%, #123d72 55%, #1B4F8C 100%)",
            color: "white",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.12)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  fontWeight: 700,
                }}
              >
                {payload.initials}
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <BrandMark />
                <span style={{ fontSize: 18, opacity: 0.65 }}>{payload.badgeLabel}</span>
              </div>
            </div>
            <div
              style={{
                borderRadius: 999,
                border: `1px solid ${payload.accent}`,
                background: "rgba(255,255,255,0.08)",
                padding: "10px 20px",
                fontSize: 18,
                fontWeight: 600,
                color: payload.accent,
              }}
            >
              {payload.chipLabel}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
            {medalSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={medalSrc}
                width={180}
                height={180}
                alt=""
                style={{
                  width: 180,
                  height: 180,
                  objectFit: "contain",
                }}
              />
            ) : (
              <div
                style={{
                  width: 140,
                  height: 140,
                  borderRadius: 32,
                  border: `3px solid ${payload.accent}`,
                  background: "rgba(0,0,0,0.28)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 72,
                }}
              >
                {payload.emoji}
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
              <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.05 }}>
                {payload.achievementTitle}
              </div>
              <div style={{ fontSize: 28, opacity: 0.9, lineHeight: 1.3, fontWeight: 600 }}>
                {payload.fact}
              </div>
              {payload.detail ? (
                <div style={{ fontSize: 22, opacity: 0.72, lineHeight: 1.35 }}>
                  {payload.detail}
                </div>
              ) : null}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span style={{ fontSize: 18, opacity: 0.6, textTransform: "uppercase" }}>
                Jugador
              </span>
              <span style={{ fontSize: 34, fontWeight: 700 }}>{payload.playerTitle}</span>
              <span style={{ fontSize: 22, opacity: 0.72 }}>{payload.academyName}</span>
            </div>
            <div
              style={{
                borderRadius: 20,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(0,0,0,0.22)",
                padding: "16px 24px",
                fontSize: 20,
                fontWeight: 600,
                opacity: 0.85,
              }}
            >
              mificha.mx
            </div>
          </div>
        </div>
      ),
      {
        ...size,
        headers: {
          "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        },
      },
    );
  } catch {
    return fallbackImage("Insignia verificada");
  }
}

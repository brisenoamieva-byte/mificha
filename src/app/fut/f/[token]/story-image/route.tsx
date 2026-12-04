import { ImageResponse } from "next/og";
import { peekTutorChildByShareToken } from "@/lib/tutor-family";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

/** Tarjeta vertical 9:16 para Stories / estado de WhatsApp. */
export const runtime = "nodejs";
export const preferredRegion = ["iad1", "sfo1"];

const size = { width: 1080, height: 1920 };

function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <span
      style={{
        display: "flex",
        fontSize: 34,
        color: light ? "#FFFFFF" : undefined,
      }}
    >
      <span style={{ fontWeight: 400 }}>Mi</span>
      <span style={{ fontWeight: 700 }}>Ficha</span>
    </span>
  );
}

function FallbackCard() {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 72,
        background: "linear-gradient(165deg, #081221 0%, #0F2D52 45%, #1B4F8C 100%)",
        color: "white",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <BrandMark light />
      <p style={{ fontSize: 36, marginTop: 24, opacity: 0.75 }}>Mi ficha</p>
    </div>
  );
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await context.params;
    let child = null;
    let admin = null;
    try {
      admin = createSupabaseAdminClient();
      child = await peekTutorChildByShareToken(admin, token);
    } catch {
      child = null;
    }

    if (!child || !admin) {
      return new ImageResponse(<FallbackCard />, { ...size });
    }

    const { buildOgTutorSharePayloadWithPhoto } = await import(
      "@/lib/og-tutor-share-image"
    );
    const payload = await buildOgTutorSharePayloadWithPhoto(
      admin,
      child,
      "story",
    );
    const metaLine = [payload.position, payload.category]
      .filter(Boolean)
      .join(" · ");
    const clubLine = payload.club || null;
    const hasPhoto = Boolean(payload.photoUrl);

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            position: "relative",
            background: hasPhoto
              ? "#0B1A2E"
              : "linear-gradient(165deg, #06101c 0%, #0F2D52 48%, #1B4F8C 100%)",
            color: "white",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          {hasPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={payload.photoUrl!}
              width={1080}
              height={1920}
              alt=""
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: 1080,
                height: 1920,
                objectFit: "fill",
              }}
            />
          ) : null}

          {/* Velos para leer texto sin matar la foto */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 1080,
              height: 420,
              background:
                "linear-gradient(180deg, rgba(6,16,28,0.72) 0%, rgba(6,16,28,0) 100%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              width: 1080,
              height: 780,
              background:
                "linear-gradient(0deg, rgba(6,16,28,0.92) 0%, rgba(6,16,28,0.55) 55%, rgba(6,16,28,0) 100%)",
            }}
          />

          <div
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: "100%",
              height: "100%",
              padding: "64px 56px 72px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <BrandMark light />
              <div
                style={{
                  borderRadius: 999,
                  border: "1px solid rgba(167, 243, 208, 0.5)",
                  background: "rgba(6,16,28,0.45)",
                  padding: "12px 22px",
                  fontSize: 24,
                  fontWeight: 700,
                  color: "#A7F3D0",
                }}
              >
                Para tu historia
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 22,
              }}
            >
              <div
                style={{
                  fontSize: 78,
                  fontWeight: 800,
                  lineHeight: 1.02,
                  letterSpacing: "-0.02em",
                }}
              >
                {payload.title}
              </div>

              {metaLine ? (
                <div style={{ fontSize: 34, fontWeight: 600, opacity: 0.92 }}>
                  {metaLine}
                </div>
              ) : null}

              {clubLine ? (
                <div style={{ fontSize: 28, opacity: 0.78 }}>{clubLine}</div>
              ) : null}

              {payload.statsLine ? (
                <div
                  style={{
                    display: "flex",
                    alignSelf: "flex-start",
                    borderRadius: 22,
                    border: "1px solid rgba(52, 211, 153, 0.45)",
                    background: "rgba(52, 211, 153, 0.18)",
                    padding: "18px 28px",
                    fontSize: 36,
                    fontWeight: 700,
                    color: "#A7F3D0",
                  }}
                >
                  {payload.statsLine}
                </div>
              ) : (
                <div style={{ fontSize: 28, opacity: 0.72 }}>
                  Ficha en un solo lugar
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                  marginTop: 18,
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 26, opacity: 0.72 }}>mificha.mx</div>
                  <div style={{ fontSize: 24, opacity: 0.58 }}>
                    Ármate la tuya gratis
                  </div>
                </div>
                {payload.publicCode ? (
                  <div
                    style={{
                      borderRadius: 20,
                      border: "1px solid rgba(255,255,255,0.22)",
                      background: "rgba(0,0,0,0.42)",
                      padding: "18px 28px",
                      fontSize: 36,
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                    }}
                  >
                    {payload.publicCode}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ),
      {
        ...size,
        headers: {
          "Cache-Control": "public, max-age=60, stale-while-revalidate=600",
          "Content-Type": "image/png",
        },
      },
    );
  } catch {
    return new ImageResponse(<FallbackCard />, { ...size });
  }
}

import { ImageResponse } from "next/og";
import { fetchOgPlayerSharePayload } from "@/lib/og-player-share";
import { loadOgBrandIconSrc } from "@/lib/og-brand-assets";
import { OgStoryBrandMark } from "@/lib/og-story-brand";
import { OgStoryInsignias } from "@/lib/og-story-insignias-ui";
import {
  fetchAchievementKeysForSlug,
  loadStoryInsigniaItems,
  storyInsigniaLayout,
} from "@/lib/og-story-insignias";
import {
  createSupabaseAdminClient,
  signPlayerPhotoUrl,
} from "@/lib/supabase-admin";

/** Tarjeta vertical 9:16 para Stories — fichas de academia. */
export const runtime = "nodejs";
export const preferredRegion = ["iad1", "sfo1"];

const size = { width: 1080, height: 1920 };
const PHOTO_W = 920;

function FallbackCard({ iconSrc }: { iconSrc: string }) {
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
      <OgStoryBrandMark iconSrc={iconSrc} fontSize={40} iconSize={56} />
      <p style={{ fontSize: 36, marginTop: 24, opacity: 0.75 }}>
        Ficha verificada
      </p>
    </div>
  );
}

async function resolveAcademyStoryPhoto(slug: string): Promise<string | null> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("players")
      .select("photo_url")
      .eq("slug", slug)
      .eq("is_public", true)
      .not("public_consent_at", "is", null)
      .maybeSingle();
    if (!data?.photo_url) return null;
    const signed = await signPlayerPhotoUrl(data.photo_url);
    if (!signed) return null;
    const { orientPhotoForOg } = await import("@/lib/og-tutor-share-image");
    return orientPhotoForOg(signed, "story");
  } catch {
    return null;
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const iconSrc = await loadOgBrandIconSrc().catch(() => "");
  try {
    const { slug } = await context.params;
    const payload = await fetchOgPlayerSharePayload(slug);
    if (!payload) {
      return new ImageResponse(<FallbackCard iconSrc={iconSrc} />, { ...size });
    }

    let insigniaKeys: string[] = [];
    try {
      const admin = createSupabaseAdminClient();
      insigniaKeys = await fetchAchievementKeysForSlug(admin, slug);
    } catch {
      insigniaKeys = [];
    }

    const allInsignias = await loadStoryInsigniaItems(insigniaKeys);
    const layout = storyInsigniaLayout(allInsignias.length);
    const visible = allInsignias.slice(0, layout.maxShow);
    const overflowCount = Math.max(0, allInsignias.length - visible.length);

    const photoUrl = await resolveAcademyStoryPhoto(slug);
    const hasPhoto = Boolean(photoUrl);
    const photoH = layout.photoH;
    const metaLine = [payload.positionLabel, payload.categoryLabel]
      .filter((part) => part && part !== "Sin categoría")
      .join(" · ");
    const statsLine =
      payload.stats.matches > 0 ||
      payload.stats.goals > 0 ||
      payload.stats.assists > 0
        ? `${payload.stats.matches} PJ · ${payload.stats.goals} G · ${payload.stats.assists} A`
        : null;

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            background:
              "linear-gradient(165deg, #06101c 0%, #0F2D52 48%, #1B4F8C 100%)",
            color: "white",
            fontFamily: "system-ui, sans-serif",
            padding: "56px 48px 64px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <OgStoryBrandMark iconSrc={iconSrc} />
            <div
              style={{
                borderRadius: 999,
                border: "1px solid rgba(167, 243, 208, 0.5)",
                background: "rgba(52, 211, 153, 0.14)",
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
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: visible.length > 0 ? 20 : 28,
              marginTop: 28,
              marginBottom: 24,
            }}
          >
            {hasPhoto ? (
              <div
                style={{
                  width: PHOTO_W,
                  height: photoH,
                  borderRadius: 40,
                  overflow: "hidden",
                  border: "3px solid rgba(255,255,255,0.2)",
                  display: "flex",
                  background: "rgba(0,0,0,0.25)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl!}
                  width={PHOTO_W}
                  height={photoH}
                  alt=""
                  style={{
                    width: PHOTO_W,
                    height: photoH,
                    objectFit: "fill",
                  }}
                />
              </div>
            ) : (
              <div
                style={{
                  width: 320,
                  height: 320,
                  borderRadius: 44,
                  background: "rgba(52, 211, 153, 0.14)",
                  border: "2px solid rgba(52, 211, 153, 0.45)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 108,
                  fontWeight: 700,
                  color: "#6EE7B7",
                }}
              >
                {payload.initials}
              </div>
            )}

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 12,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontSize: 64,
                  fontWeight: 800,
                  lineHeight: 1.05,
                  letterSpacing: "-0.02em",
                  textAlign: "center",
                }}
              >
                {payload.title}
              </div>
              {metaLine ? (
                <div style={{ fontSize: 28, fontWeight: 600, opacity: 0.9 }}>
                  {metaLine}
                </div>
              ) : null}
              <div style={{ fontSize: 24, opacity: 0.72, textAlign: "center" }}>
                {payload.academyName}
              </div>
              {statsLine ? (
                <div
                  style={{
                    display: "flex",
                    marginTop: 2,
                    borderRadius: 20,
                    border: "1px solid rgba(52, 211, 153, 0.45)",
                    background: "rgba(52, 211, 153, 0.16)",
                    padding: "12px 24px",
                    fontSize: 28,
                    fontWeight: 700,
                    color: "#A7F3D0",
                  }}
                >
                  {statsLine}
                </div>
              ) : null}
              <OgStoryInsignias
                items={visible}
                size={layout.size}
                gap={layout.gap}
                showLabels={layout.showLabels}
                overflowCount={overflowCount}
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontSize: 26, opacity: 0.7 }}>mificha.mx</div>
              <div style={{ fontSize: 22, opacity: 0.55 }}>
                Ármate la tuya gratis
              </div>
            </div>
            <div
              style={{
                borderRadius: 18,
                border: "1px solid rgba(255,255,255,0.18)",
                background: "rgba(0,0,0,0.28)",
                padding: "16px 26px",
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              Ficha verificada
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
    return new ImageResponse(<FallbackCard iconSrc={iconSrc} />, { ...size });
  }
}

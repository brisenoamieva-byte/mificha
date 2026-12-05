import { ImageResponse } from "next/og";
import { peekTutorChildByShareToken } from "@/lib/tutor-family";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { loadOgBrandIconSrc } from "@/lib/og-brand-assets";
import { OgStoryBrandMark } from "@/lib/og-story-brand";
import { OgStoryInsignias } from "@/lib/og-story-insignias-ui";
import {
  fetchAchievementKeysForPlayerIds,
  loadStoryInsigniaItems,
  storyInsigniaLayout,
} from "@/lib/og-story-insignias";

/** Tarjeta vertical 9:16 para Stories / estado de WhatsApp. */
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
      <p style={{ fontSize: 36, marginTop: 24, opacity: 0.75 }}>Mi ficha</p>
    </div>
  );
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const iconSrc = await loadOgBrandIconSrc().catch(() => "");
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
      return new ImageResponse(<FallbackCard iconSrc={iconSrc} />, { ...size });
    }

    const playerIds = new Set<string>();
    if (child.linked_player_id) playerIds.add(child.linked_player_id);
    for (const membership of child.memberships ?? []) {
      if (membership.player_id) playerIds.add(membership.player_id);
    }

    let insigniaKeys: string[] = [];
    try {
      insigniaKeys = await fetchAchievementKeysForPlayerIds(
        admin,
        [...playerIds],
      );
    } catch {
      insigniaKeys = [];
    }

    const allInsignias = await loadStoryInsigniaItems(insigniaKeys);
    const layout = storyInsigniaLayout(allInsignias.length);
    const visible = allInsignias.slice(0, layout.maxShow);
    const overflowCount = Math.max(0, allInsignias.length - visible.length);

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
    const photoH = layout.photoH;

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
                  src={payload.photoUrl!}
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
              {clubLine ? (
                <div style={{ fontSize: 24, opacity: 0.72, textAlign: "center" }}>
                  {clubLine}
                </div>
              ) : null}
              {payload.statsLine ? (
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
                  {payload.statsLine}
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
            {payload.publicCode ? (
              <div
                style={{
                  borderRadius: 18,
                  border: "1px solid rgba(255,255,255,0.18)",
                  background: "rgba(0,0,0,0.28)",
                  padding: "16px 26px",
                  fontSize: 34,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                }}
              >
                {payload.publicCode}
              </div>
            ) : null}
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

import { ImageResponse } from "next/og";
import { peekTutorChildByShareToken } from "@/lib/tutor-family";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { loadOgBrandIconSrc } from "@/lib/og-brand-assets";
import { OgStoryBrandMark } from "@/lib/og-story-brand";
import { OgStoryCard } from "@/lib/og-story-card";
import {
  fetchAchievementKeysForPlayerIds,
  loadStoryInsigniaItems,
  storyInsigniaLayout,
} from "@/lib/og-story-insignias";

/** Tarjeta vertical 9:16 para Stories / estado de WhatsApp. */
export const runtime = "nodejs";
export const preferredRegion = ["iad1", "sfo1"];

const size = { width: 1080, height: 1920 };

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
      insigniaKeys = await fetchAchievementKeysForPlayerIds(admin, [
        ...playerIds,
      ]);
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
    const metaLine = payload.category
      ? payload.category.replace(" · Generación ", " · Gen. ")
      : null;

    return new ImageResponse(
      (
        <OgStoryCard
          iconSrc={iconSrc}
          photoUrl={payload.photoUrl}
          initials={payload.initials}
          title={payload.title}
          positionLabel={payload.position}
          metaLine={metaLine}
          clubLine={payload.club}
          detailChips={payload.detailChips}
          statsChips={payload.statsChips}
          insignias={visible}
          layout={layout}
          overflowCount={overflowCount}
        />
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

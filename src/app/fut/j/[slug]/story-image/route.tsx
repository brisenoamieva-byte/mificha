import { ImageResponse } from "next/og";
import { fetchOgPlayerSharePayload } from "@/lib/og-player-share";
import { loadOgBrandIconSrc } from "@/lib/og-brand-assets";
import { OgStoryBrandMark } from "@/lib/og-story-brand";
import { OgStoryCard } from "@/lib/og-story-card";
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
    const metaLine =
      payload.categoryLabel && payload.categoryLabel !== "Sin categoría"
        ? payload.categoryLabel
        : null;
    const statsChips: Array<{ value: string; label: string }> = [];
    if (payload.stats.matches > 0) {
      statsChips.push({
        value: String(payload.stats.matches),
        label: "PJ",
      });
    }
    if (payload.stats.goals > 0) {
      statsChips.push({
        value: String(payload.stats.goals),
        label: "Goles",
      });
    }
    if (payload.stats.assists > 0) {
      statsChips.push({
        value: String(payload.stats.assists),
        label: "Asist.",
      });
    }

    return new ImageResponse(
      (
        <OgStoryCard
          iconSrc={iconSrc}
          photoUrl={photoUrl}
          initials={payload.initials}
          title={payload.title}
          positionLabel={payload.positionLabel}
          metaLine={metaLine}
          clubLine={payload.academyName}
          statsChips={statsChips}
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

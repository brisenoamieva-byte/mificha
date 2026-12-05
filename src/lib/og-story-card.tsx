import { OgStoryBrandMark } from "@/lib/og-story-brand";
import { OgStoryInsignias } from "@/lib/og-story-insignias-ui";
import type {
  StoryInsigniaItem,
  StoryInsigniaLayout,
} from "@/lib/og-story-insignias";
import { storyDisplayTitle } from "@/lib/og-story-insignias";

/**
 * Composición 9:16 para Instagram / WhatsApp Stories.
 * Foto siempre 4:5 (sin stretch). Insignias hero cuando son pocas.
 */
export function OgStoryCard({
  iconSrc,
  photoUrl,
  initials,
  title,
  metaLine,
  clubLine,
  statsLine,
  insignias,
  layout,
  overflowCount = 0,
  footerRight,
}: {
  iconSrc: string;
  photoUrl: string | null;
  initials: string;
  title: string;
  metaLine: string | null;
  clubLine: string | null;
  statsLine: string | null;
  insignias: StoryInsigniaItem[];
  layout: StoryInsigniaLayout;
  overflowCount?: number;
  footerRight: string | null;
}) {
  const displayTitle = storyDisplayTitle(title);
  const hasPhoto = Boolean(photoUrl);
  const { photoW, photoH } = layout;
  const hasInsignias = insignias.length > 0 || overflowCount > 0;

  return (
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
        padding: "48px 44px 52px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <OgStoryBrandMark iconSrc={iconSrc} fontSize={36} iconSize={48} />
        {footerRight ? (
          <div
            style={{
              borderRadius: 16,
              border: "1px solid rgba(255,255,255,0.2)",
              background: "rgba(0,0,0,0.28)",
              padding: "12px 20px",
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            {footerRight}
          </div>
        ) : (
          <div
            style={{
              borderRadius: 999,
              border: "1px solid rgba(167, 243, 208, 0.4)",
              background: "rgba(52, 211, 153, 0.12)",
              padding: "10px 18px",
              fontSize: 22,
              fontWeight: 700,
              color: "#A7F3D0",
            }}
          >
            Ficha verificada
          </div>
        )}
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: 36,
          gap: hasInsignias ? 18 : 26,
        }}
      >
        {hasPhoto ? (
          <div
            style={{
              width: photoW,
              height: photoH,
              borderRadius: 36,
              overflow: "hidden",
              border: "3px solid rgba(255,255,255,0.22)",
              display: "flex",
              background: "rgba(0,0,0,0.25)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoUrl!}
              width={photoW}
              height={photoH}
              alt=""
              style={{
                width: photoW,
                height: photoH,
                // Misma ratio 4:5 que el crop de sharp → sin stretch
                objectFit: "fill",
              }}
            />
          </div>
        ) : (
          <div
            style={{
              width: 300,
              height: 300,
              borderRadius: 44,
              background: "rgba(52, 211, 153, 0.14)",
              border: "2px solid rgba(52, 211, 153, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 100,
              fontWeight: 700,
              color: "#6EE7B7",
            }}
          >
            {initials}
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
            textAlign: "center",
            maxWidth: 980,
          }}
        >
          <div
            style={{
              fontSize: 72,
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              textAlign: "center",
            }}
          >
            {displayTitle}
          </div>
          {metaLine ? (
            <div style={{ fontSize: 34, fontWeight: 600, opacity: 0.92 }}>
              {metaLine}
            </div>
          ) : null}
          {clubLine ? (
            <div style={{ fontSize: 28, opacity: 0.75, textAlign: "center" }}>
              {clubLine}
            </div>
          ) : null}
          {statsLine ? (
            <div
              style={{
                display: "flex",
                marginTop: 4,
                borderRadius: 20,
                border: "1px solid rgba(52, 211, 153, 0.45)",
                background: "rgba(52, 211, 153, 0.16)",
                padding: "14px 28px",
                fontSize: 30,
                fontWeight: 700,
                color: "#A7F3D0",
              }}
            >
              {statsLine}
            </div>
          ) : null}
          <OgStoryInsignias
            items={insignias}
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
          marginTop: 12,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ fontSize: 28, fontWeight: 600, opacity: 0.78 }}>
            mificha.mx
          </div>
          <div style={{ fontSize: 24, opacity: 0.55 }}>Ármate la tuya gratis</div>
        </div>
      </div>
    </div>
  );
}

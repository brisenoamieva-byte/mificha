import { OgStoryBrandMark } from "@/lib/og-story-brand";
import { OgStoryInsignias } from "@/lib/og-story-insignias-ui";
import type {
  StoryInsigniaItem,
  StoryInsigniaLayout,
} from "@/lib/og-story-insignias";
import {
  storyDisplayClub,
  storyDisplayTitle,
} from "@/lib/og-story-insignias";

/**
 * Composición 9:16 para Instagram / WhatsApp Stories.
 * Foto ancla 4:5. Con insignias el flex es la medalla (sin PJ).
 * Safe-area: reloj arriba / reply abajo.
 */
export function OgStoryCard({
  iconSrc,
  photoUrl,
  initials,
  title,
  positionLabel,
  metaLine,
  clubLine,
  detailChips = [],
  statsChips = [],
  insignias,
  layout,
  overflowCount = 0,
}: {
  iconSrc: string;
  photoUrl: string | null;
  initials: string;
  title: string;
  /** Chip de identidad (ej. Portero). */
  positionLabel?: string | null;
  metaLine: string | null;
  clubLine: string | null;
  detailChips?: string[];
  statsChips?: Array<{ value: string; label: string }>;
  insignias: StoryInsigniaItem[];
  layout: StoryInsigniaLayout;
  overflowCount?: number;
  /** @deprecated Story siempre muestra “Ficha verificada” (el código MF no flexea). */
  footerRight?: string | null;
}) {
  const displayTitle = storyDisplayTitle(title);
  const displayClub = storyDisplayClub(clubLine);
  const hasPhoto = Boolean(photoUrl);
  const { photoW, photoH } = layout;
  const hasInsignias = insignias.length > 0 || overflowCount > 0;
  // Con medallas: un solo golpe (insignias). PJ solo brilla sin ellas.
  const hasStats = statsChips.length > 0 && !hasInsignias;
  const hasDetails = detailChips.length > 0 && !hasInsignias;
  const titleSize = hasInsignias
    ? displayTitle.length > 18
      ? 56
      : 64
    : displayTitle.length > 18
      ? 64
      : 74;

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
        // Más padding abajo: el CTA sale de la zona de reply IG/WA.
        padding: "72px 48px 120px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexShrink: 0,
        }}
      >
        <OgStoryBrandMark iconSrc={iconSrc} fontSize={34} iconSize={44} />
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
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: hasInsignias ? 16 : 22,
          // Bloque pegado a la foto (cierra hueco azul muerto).
          gap: hasInsignias ? 36 : 44,
        }}
      >
        <div
          style={{
            display: "flex",
            position: "relative",
            alignItems: "center",
            justifyContent: "center",
            width: photoW + 48,
            height: photoH + 28,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              position: "absolute",
              width: photoW + 120,
              height: photoH + 80,
              borderRadius: 999,
              background:
                "radial-gradient(circle, rgba(52,211,153,0.22) 0%, rgba(27,79,140,0.12) 42%, transparent 72%)",
            }}
          />
          {hasPhoto ? (
            <div
              style={{
                width: photoW,
                height: photoH,
                borderRadius: 32,
                overflow: "hidden",
                border: "3px solid rgba(255,255,255,0.28)",
                display: "flex",
                background: "rgba(0,0,0,0.25)",
                flexShrink: 0,
                boxShadow: "0 28px 60px rgba(0,0,0,0.35)",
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
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: hasInsignias ? 8 : 10,
            textAlign: "center",
            maxWidth: 980,
            flexShrink: 0,
          }}
        >
          {positionLabel ? (
            <div
              style={{
                display: "flex",
                borderRadius: 999,
                border: "1px solid rgba(167, 243, 208, 0.45)",
                background: "rgba(52, 211, 153, 0.16)",
                padding: hasInsignias ? "6px 18px" : "8px 22px",
                fontSize: hasInsignias ? 20 : 24,
                fontWeight: 800,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "#A7F3D0",
              }}
            >
              {positionLabel}
            </div>
          ) : null}

          <div
            style={{
              fontSize: titleSize,
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              textAlign: "center",
            }}
          >
            {displayTitle}
          </div>

          {metaLine ? (
            <div
              style={{
                fontSize: hasInsignias ? 24 : 28,
                fontWeight: 600,
                opacity: 0.9,
                lineHeight: 1.25,
              }}
            >
              {metaLine}
            </div>
          ) : null}

          {displayClub ? (
            <div
              style={{
                fontSize: hasInsignias ? 22 : 26,
                fontWeight: 600,
                opacity: 0.8,
                textAlign: "center",
                letterSpacing: "-0.01em",
              }}
            >
              {displayClub}
            </div>
          ) : null}

          {hasStats ? (
            <div
              style={{
                display: "flex",
                gap: 14,
                marginTop: 10,
                alignItems: "stretch",
              }}
            >
              {statsChips.map((chip) => (
                <div
                  key={`${chip.label}-${chip.value}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    minWidth: statsChips.length === 1 ? 180 : 124,
                    borderRadius: 24,
                    border: "1px solid rgba(52, 211, 153, 0.45)",
                    background: "rgba(0,0,0,0.28)",
                    padding: "16px 22px 14px",
                    gap: 4,
                  }}
                >
                  <div
                    style={{
                      fontSize: statsChips.length === 1 ? 52 : 40,
                      fontWeight: 800,
                      lineHeight: 1,
                      color: "#ECFDF5",
                      letterSpacing: "-0.03em",
                    }}
                  >
                    {chip.value}
                  </div>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      color: "#6EE7B7",
                      opacity: 0.95,
                    }}
                  >
                    {chip.label}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {hasDetails ? (
            <div
              style={{
                display: "flex",
                gap: 10,
                marginTop: 2,
                flexWrap: "wrap",
                justifyContent: "center",
              }}
            >
              {detailChips.map((chip) => (
                <div
                  key={chip}
                  style={{
                    display: "flex",
                    borderRadius: 999,
                    border: "1px solid rgba(255,255,255,0.18)",
                    background: "rgba(255,255,255,0.08)",
                    padding: "7px 14px",
                    fontSize: 20,
                    fontWeight: 600,
                    opacity: 0.88,
                  }}
                >
                  {chip}
                </div>
              ))}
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
          flexShrink: 0,
          marginTop: 4,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ fontSize: 26, fontWeight: 700, opacity: 0.92 }}>
            mificha.mx
          </div>
          <div style={{ fontSize: 22, opacity: 0.7 }}>
            Esta es mi ficha · Haz la tuya gratis
          </div>
        </div>
      </div>
    </div>
  );
}

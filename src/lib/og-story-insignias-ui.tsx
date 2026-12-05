import type { StoryInsigniaItem } from "@/lib/og-story-insignias";

/** Fila/wrap de insignias para ImageResponse (Satori). */
export function OgStoryInsignias({
  items,
  size,
  gap,
  showLabels,
  overflowCount = 0,
}: {
  items: StoryInsigniaItem[];
  size: number;
  gap: number;
  showLabels: boolean;
  overflowCount?: number;
}) {
  if (items.length === 0 && overflowCount <= 0) return null;

  const labelSize = Math.max(20, Math.round(size * 0.18));

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "flex-start",
        gap,
        maxWidth: 980,
        marginTop: 8,
      }}
    >
      {items.map((item) => (
        <div
          key={item.key}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            width: showLabels ? Math.max(size + 16, 140) : size,
          }}
        >
          {item.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.src}
              width={size}
              height={size}
              alt=""
              style={{
                width: size,
                height: size,
                objectFit: "contain",
              }}
            />
          ) : (
            <div
              style={{
                width: size,
                height: size,
                borderRadius: Math.round(size * 0.28),
                border: "2px solid rgba(255,255,255,0.22)",
                background: "rgba(0,0,0,0.28)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: Math.round(size * 0.42),
              }}
            >
              {item.emoji}
            </div>
          )}
          {showLabels ? (
            <div
              style={{
                fontSize: labelSize,
                fontWeight: 700,
                opacity: 0.92,
                textAlign: "center",
                lineHeight: 1.15,
              }}
            >
              {item.title}
            </div>
          ) : null}
        </div>
      ))}
      {overflowCount > 0 ? (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: Math.round(size * 0.28),
            border: "2px solid rgba(167, 243, 208, 0.45)",
            background: "rgba(52, 211, 153, 0.14)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: Math.round(size * 0.36),
            fontWeight: 800,
            color: "#A7F3D0",
          }}
        >
          +{overflowCount}
        </div>
      ) : null}
    </div>
  );
}

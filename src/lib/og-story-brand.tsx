/**
 * Lockup de marca para tarjetas OG / Stories.
 * Escudo arriba-izquierda junto al wordmark: se lee al abrir la historia
 * sin tapar la foto del jugador.
 */
export function OgStoryBrandMark({
  iconSrc,
  fontSize = 34,
  iconSize = 44,
}: {
  iconSrc: string;
  fontSize?: number;
  iconSize?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: Math.round(iconSize * 0.28),
      }}
    >
      {iconSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={iconSrc}
          width={iconSize}
          height={iconSize}
          alt=""
          style={{
            width: iconSize,
            height: iconSize,
            borderRadius: Math.round(iconSize * 0.22),
          }}
        />
      ) : null}
      <span style={{ display: "flex", fontSize, color: "#FFFFFF" }}>
        <span style={{ fontWeight: 400 }}>Mi</span>
        <span style={{ fontWeight: 700 }}>Ficha</span>
      </span>
    </div>
  );
}

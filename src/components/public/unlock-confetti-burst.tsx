"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

const COLORS = [
  "#0b3d91",
  "#c8102e",
  "#006341",
  "#f7b32b",
  "#ea580c",
  "#128C7E",
  "#f8fafc",
];

type UnlockConfettiBurstProps = {
  active: boolean;
  className?: string;
  /** Piezas en el burst (estilo A). */
  count?: number;
};

/**
 * Confeti corto tipo explosión alrededor de la medalla (anuncio de insignia).
 * Respeta prefers-reduced-motion vía CSS.
 */
export function UnlockConfettiBurst({
  active,
  className,
  count = 36,
}: UnlockConfettiBurstProps) {
  const pieces = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + ((i * 17) % 10) * 0.03;
      const dist = 90 + ((i * 37) % 50);
      const wide = i % 3 === 0;
      return {
        id: i,
        color: COLORS[i % COLORS.length],
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist - 16,
        r: ((i * 47) % 520) - 260,
        delay: (i % 8) * 0.015,
        wide,
      };
    });
  }, [count]);

  if (!active) return null;

  return (
    <div
      className={cn("mf-unlock-burst pointer-events-none absolute inset-0 overflow-hidden", className)}
      aria-hidden
    >
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className={cn("mf-unlock-burst-piece", piece.wide && "mf-unlock-burst-piece-wide")}
          style={{
            background: piece.color,
            ["--x" as string]: `${piece.x}px`,
            ["--y" as string]: `${piece.y}px`,
            ["--r" as string]: `${piece.r}deg`,
            ["--d" as string]: `${piece.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

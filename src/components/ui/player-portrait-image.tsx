"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

interface PlayerPortraitImageProps {
  src: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  sizes?: string;
  priority?: boolean;
  /** Iniciales si falla la carga (mejor que ·· en Explorar). */
  fallbackLabel?: string;
}

function initialsFromAlt(alt: string, fallbackLabel?: string) {
  if (fallbackLabel?.trim()) return fallbackLabel.trim().slice(0, 2);
  const cleaned = alt.replace(/^Retrato de\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "··";
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase("es-MX");
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toLocaleUpperCase("es-MX");
}

function PortraitFallback({
  alt,
  className,
  label,
}: {
  alt: string;
  className?: string;
  label: string;
}) {
  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center bg-mf-canvas text-sm font-semibold text-mf-text-muted",
        className,
      )}
      aria-label={alt}
    >
      {label}
    </div>
  );
}

function isAppLocalAsset(src: string) {
  return src.startsWith("/") && !src.startsWith("/fut/api/");
}

/** Retrato optimizado: next/image en assets locales, img nativo en URLs remotas / proxy. */
export function PlayerPortraitImage({
  src,
  alt,
  className,
  objectPosition = "50% 18%",
  sizes = "(max-width: 640px) 50vw, 320px",
  priority = false,
  fallbackLabel,
}: PlayerPortraitImageProps) {
  const [failed, setFailed] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src);
  const label = useMemo(
    () => initialsFromAlt(alt, fallbackLabel),
    [alt, fallbackLabel],
  );
  const isLocalAsset = isAppLocalAsset(currentSrc);

  useEffect(() => {
    setCurrentSrc(src);
    setFailed(false);
  }, [src]);

  if (failed || !currentSrc) {
    return <PortraitFallback alt={alt} className={className} label={label} />;
  }

  if (isLocalAsset) {
    return (
      <Image
        src={currentSrc}
        alt={alt}
        fill
        priority={priority}
        className={cn("object-cover", className)}
        style={{ objectPosition }}
        sizes={sizes}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={currentSrc}
      alt={alt}
      className={cn("h-full w-full object-cover", className)}
      style={{ objectPosition }}
      referrerPolicy="no-referrer"
      loading={priority ? "eager" : "lazy"}
      onError={() => setFailed(true)}
    />
  );
}

interface PlayerPortraitThumbProps {
  src: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  sizes?: string;
  fallbackLabel?: string;
}

export function PlayerPortraitThumb({
  src,
  alt,
  className,
  objectPosition = "50% 20%",
  sizes = "40px",
  fallbackLabel,
}: PlayerPortraitThumbProps) {
  const [failed, setFailed] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src);
  const label = useMemo(
    () => initialsFromAlt(alt, fallbackLabel),
    [alt, fallbackLabel],
  );
  const isLocalAsset = isAppLocalAsset(currentSrc);

  useEffect(() => {
    setCurrentSrc(src);
    setFailed(false);
  }, [src]);

  if (failed || !currentSrc) {
    return <PortraitFallback alt={alt} className={className} label={label} />;
  }

  if (isLocalAsset) {
    return (
      <Image
        src={currentSrc}
        alt={alt}
        fill
        className={cn("object-cover", className)}
        style={{ objectPosition }}
        sizes={sizes}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={currentSrc}
      alt={alt}
      className={cn("h-full w-full object-cover", className)}
      style={{ objectPosition }}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface PlayerPortraitImageProps {
  src: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  sizes?: string;
  priority?: boolean;
}

function PortraitFallback({
  alt,
  className,
}: {
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center bg-mf-canvas text-sm font-semibold text-mf-text-muted",
        className,
      )}
      aria-label={alt}
    >
      ··
    </div>
  );
}

/** Retrato optimizado: next/image en assets locales, img nativo en URLs remotas (Supabase, etc.). */
export function PlayerPortraitImage({
  src,
  alt,
  className,
  objectPosition = "50% 18%",
  sizes = "(max-width: 640px) 50vw, 320px",
  priority = false,
}: PlayerPortraitImageProps) {
  const [failed, setFailed] = useState(false);
  const isLocalAsset = src.startsWith("/");

  if (failed || !src) {
    return <PortraitFallback alt={alt} className={className} />;
  }

  if (isLocalAsset) {
    return (
      <Image
        src={src}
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
      src={src}
      alt={alt}
      className={cn("h-full w-full object-cover", className)}
      style={{ objectPosition }}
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
}

export function PlayerPortraitThumb({
  src,
  alt,
  className,
  objectPosition = "50% 20%",
  sizes = "40px",
}: PlayerPortraitThumbProps) {
  const [failed, setFailed] = useState(false);
  const isLocalAsset = src.startsWith("/");

  if (failed || !src) {
    return <PortraitFallback alt={alt} className={className} />;
  }

  if (isLocalAsset) {
    return (
      <Image
        src={src}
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
      src={src}
      alt={alt}
      className={cn("h-full w-full object-cover", className)}
      style={{ objectPosition }}
      onError={() => setFailed(true)}
    />
  );
}

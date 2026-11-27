"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

interface CardImageProps {
  src: string;
  alt: string;
  sizes: string;
  preload?: boolean;
}

/**
 * Listing photo inside a fixed-ratio box (no layout shift, FR-027). Product photos sit on a light
 * background (`object-contain`). If the file fails to load, a same-size neutral placeholder with
 * the same text alternative replaces it (spec edge case).
 */
export function CardImage({ src, alt, sizes, preload }: CardImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div role="img" aria-label={alt} className="absolute inset-0 flex items-center justify-center text-muted">
        <ImageOff aria-hidden="true" className="size-8" />
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      unoptimized={src.toLowerCase().split("?")[0].endsWith(".svg")}
      onError={() => setFailed(true)}
      className="object-contain p-3 transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:scale-105"
    />
  );
}

"use client";

import { useImageWarmup, type WarmupImage } from "@/hooks/use-image-warmup";

type ImageWarmupProps = {
  /** Images in page order, with the `sizes` they show at. */
  sources: readonly WarmupImage[];
};

/** Loads a page's images ahead of the scroll (see `useImageWarmup`). */
export function ImageWarmup({ sources }: ImageWarmupProps) {
  useImageWarmup(sources);
  return null;
}

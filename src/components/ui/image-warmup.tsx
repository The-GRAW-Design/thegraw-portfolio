"use client";

import { useImageWarmup } from "@/hooks/use-image-warmup";

type ImageWarmupProps = {
  /** Image URLs in page order. */
  sources: readonly string[];
};

/** Loads a page's images ahead of the scroll (see `useImageWarmup`). */
export function ImageWarmup({ sources }: ImageWarmupProps) {
  useImageWarmup(sources);
  return null;
}

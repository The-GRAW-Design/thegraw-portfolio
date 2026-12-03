"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useWebGLSupport } from "@/features/dither-image/hooks/use-webgl-support";
import type { DitherImageProps } from "@/features/dither-image/types";
import { FULL_FRAME } from "@/features/dither-image/utils/frame";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/utils/cn";
import { DESKTOP_QUERY } from "@/constants/breakpoints";

const DitherCanvas = dynamic(
  () =>
    import("@/features/dither-image/components/dither-canvas").then(
      (module) => module.DitherCanvas,
    ),
  { ssr: false },
);

const DitherFallback = dynamic(
  () =>
    import("@/features/dither-image/components/dither-fallback").then(
      (module) => module.DitherFallback,
    ),
  { ssr: false },
);

/**
 * Image rendered through the Figma gradient map + quantization effects, in
 * constant motion in WebGL; a static 2D-canvas render is used without WebGL2
 * or with reduced motion.
 * Fills its positioned parent, whose background shows until the image forms.
 * Nothing loads until the scroll comes within a screen of it.
 */
export function DitherImage({
  src,
  video,
  videoAv1,
  palette,
  rampSource = false,
  alt,
  pixelSize = 1,
  opacity = 1,
  offset = 0,
  scatter = 0,
  scatterLift = 1,
  mobileScatter = scatter,
  quantize = "ordered",
  levels = 3,
  mobileLevels = levels,
  brightness = 100,
  contrast = 1,
  frame = FULL_FRAME,
  mobileFrame = frame,
  animation = "intro",
  disturbance,
  coveredBy,
  className,
}: DitherImageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const near = useNearViewport(rootRef, { section: true });
  const webgl = useWebGLSupport();
  const reducedMotion = useReducedMotion();
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const options = {
    src,
    palette,
    rampSource,
    pixelSize,
    opacity,
    offset,
    scatter: desktop ? scatter : mobileScatter,
    scatterLift,
    quantize,
    levels: desktop ? levels : mobileLevels,
    brightness,
    contrast,
    frame: desktop ? frame : mobileFrame,
  };

  return (
    <div
      ref={rootRef}
      role={alt ? "img" : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
    >
      {webgl === null || !near ? null : webgl && !reducedMotion ? (
        <DitherCanvas
          {...options}
          video={video}
          videoAv1={videoAv1}
          animation={animation}
          disturbance={disturbance}
          coveredBy={coveredBy}
        />
      ) : (
        <DitherFallback {...options} />
      )}
    </div>
  );
}

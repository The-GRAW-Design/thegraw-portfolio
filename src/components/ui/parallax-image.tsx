"use client";

import Image from "next/image";
import { useRef, type CSSProperties } from "react";
import { EASE, gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

type ParallaxImageProps = {
  src: string;
  alt: string;
  /** Classes for the clipping wrapper (defaults to filling its parent). */
  className?: string;
  /** Classes for the image, e.g. a Figma crop via `object-[x_y]`. */
  imageClassName?: string;
  sizes?: string;
  /** Above the fold: loaded first, at high priority (`preload`). */
  priority?: boolean;
  /** Travel in percent of the image height. */
  amount?: number;
  /**
   * Entrance: the image starts zoomed in and settles into its frame, on load
   * or once it scrolls into view; `paint`: as the page paints, in CSS, for
   * the first screen (same zoom and timing, see `--animate-settle`).
   */
  settle?: "load" | "scroll" | "paint";
};

/** Zoom the image settles from, and how long it takes. */
const SETTLE_SCALE = 1.2;
const SETTLE_DURATION = 1.8;
/**
 * The page paints the image at the middle of its drift, before the scripts
 * run; then it glides to where the scroll puts it instead of jumping there,
 * covering this share of the way left per 60fps frame. Counted in frames, at
 * most two at a time: the long tasks of a page starting up would otherwise
 * count as time gone by and turn the glide back into a jump.
 */
const CATCH_UP = 0.08;
const MAX_FRAMES = 2;

/** Cover image that drifts against the scroll. */
export function ParallaxImage({
  src,
  alt,
  className,
  imageClassName,
  sizes = "100vw",
  priority = false,
  amount = 5,
  settle,
}: ParallaxImageProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  /** Zoom that keeps the frame covered along the whole drift. */
  const driftScale = 1 + (amount * 2.5) / 100;

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const drift = gsap.fromTo(
          "img",
          { yPercent: -amount, scale: driftScale },
          { yPercent: amount, ease: "none", paused: true },
        );
        // Follows the scroll (as a scrub), blended in from the middle.
        let blend = 0;
        const follow = (progress: number) =>
          drift.progress(0.5 + (progress - 0.5) * blend);
        const scroll = ScrollTrigger.create({
          trigger: wrapperRef.current,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => follow(self.progress),
          onRefresh: (self) => follow(self.progress),
        });
        follow(scroll.progress);
        const catchUp = (_time: number, deltaTime: number) => {
          const frames = Math.min(deltaTime / (1000 / 60), MAX_FRAMES);
          blend += (1 - blend) * (1 - Math.pow(1 - CATCH_UP, frames));
          if (blend > 0.999) {
            blend = 1;
            gsap.ticker.remove(catchUp);
          }
          follow(scroll.progress);
        };
        gsap.ticker.add(catchUp);

        // On its own layer, so it adds to the parallax instead of fighting it.
        if (settle === "load" || settle === "scroll")
          gsap.from("[data-parallax-settle]", {
            scale: SETTLE_SCALE,
            duration: SETTLE_DURATION,
            ease: EASE.expo,
            scrollTrigger:
              settle === "scroll"
                ? { trigger: wrapperRef.current, start: "top 90%", once: true }
                : undefined,
          });
        return () => gsap.ticker.remove(catchUp);
      });
      return () => media.revert();
    },
    { scope: wrapperRef },
  );

  return (
    <div
      ref={wrapperRef}
      className={cn("absolute inset-0 overflow-hidden", className)}
    >
      <div
        data-parallax-settle
        className={cn(
          "absolute inset-0",
          settle && "will-change-transform",
          settle === "paint" && "motion-safe:animate-settle",
        )}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={priority}
          fetchPriority={priority ? "high" : undefined}
          className={cn(
            "object-cover will-change-transform motion-safe:[transform:scale(var(--drift-scale))]",
            imageClassName,
          )}
          style={{ "--drift-scale": driftScale } as CSSProperties}
        />
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/utils/cn";

/** AV1, Main profile, level 5.0, 10-bit: the 2560×1440 encodes. */
const AV1_TYPE = 'video/mp4; codecs="av01.0.12M.10"';

type LoopVideoProps = {
  /** H.264, for browsers without AV1. */
  src: string;
  /** The same video in AV1 (far smaller), tried first. */
  av1?: string;
  /** Its first frame, shown until it plays (and instead of it, without motion). */
  poster: string;
  className?: string;
};

/**
 * A silent looping video that fills its box like `object-fit: cover`. It
 * starts downloading once its section is half a screen away, plays only
 * while it is on screen (off screen it pauses), and with reduced motion it
 * stays on its first frame.
 */
export function LoopVideo({ src, av1, poster, className }: LoopVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion) return;
    // Set here too: React leaves `muted` out of the markup, and browsers
    // only play videos on their own when they are muted.
    video.muted = true;
    let onScreen = false;
    const observer = new IntersectionObserver(([entry]) => {
      // A box only touching the screen's edge does not count.
      onScreen = entry.isIntersecting && entry.intersectionRatio > 0;
      if (onScreen) video.play().catch(() => {});
      else video.pause();
    });
    observer.observe(video);
    // Buffered ahead: a video waiting off to the side (another panel on
    // screen) is ready by the time it comes in.
    const warmup = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        warmup.disconnect();
        // Already loading (it came straight on screen): nothing to do.
        if (video.readyState > 0 || video.networkState === 2) return;
        video.preload = "auto";
        video.load();
        if (onScreen) video.play().catch(() => {});
      },
      { rootMargin: "50% 0px" },
    );
    warmup.observe(video.closest("section") ?? video);
    return () => {
      observer.disconnect();
      warmup.disconnect();
      video.pause();
    };
  }, [reducedMotion]);

  return (
    <video
      ref={videoRef}
      aria-hidden
      muted
      loop
      playsInline
      preload="none"
      poster={poster}
      className={cn("absolute inset-0 size-full object-cover", className)}
    >
      {av1 && <source src={av1} type={AV1_TYPE} />}
      <source src={src} type="video/mp4" />
    </video>
  );
}

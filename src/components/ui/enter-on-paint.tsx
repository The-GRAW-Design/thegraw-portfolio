import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/utils/cn";

/** The site's GSAP eases as their CSS curves (`globals.css`). */
const EASES = {
  expo: "var(--ease-expo)",
  out: "var(--ease-power3)",
} as const;

/** The entrance of the element itself, by blur and wipe. */
const ANIMATIONS = {
  "plain-still": "motion-safe:animate-enter",
  "blur-still": "motion-safe:animate-enter-blur",
  "plain-wipe": "motion-safe:animate-enter-wipe",
  "blur-wipe": "motion-safe:animate-enter-blur-wipe",
} as const;

type EnterOnPaintProps = {
  children: ReactNode;
  className?: string;
  /** Rise, in px. */
  distance?: number;
  /** Size it grows from. */
  scale?: number;
  /** Starting blur in px. */
  blur?: number;
  /** Seconds. */
  duration?: number;
  /** Seconds before it starts (before the first child, with a stagger). */
  delay?: number;
  ease?: keyof typeof EASES;
  /** Seconds between its children, which then enter one by one (up to 8). */
  stagger?: number;
  /** Soft mask that uncovers it from the bottom as it rises. */
  wipe?: boolean;
};

/**
 * The entrance of `AnimatedContent` (rise, zoom, blur and wipe) in CSS, so
 * it plays as the page paints instead of once the scripts have run: for
 * what the first screen shows, whose largest image the browser times as the
 * page's main content (LCP). Off when motion is reduced.
 */
export function EnterOnPaint({
  children,
  className,
  distance = 100,
  scale = 1,
  blur = 0,
  duration = 0.8,
  delay = 0,
  ease = "out",
  stagger = 0,
  wipe = false,
}: EnterOnPaintProps) {
  const style = {
    "--enter-y": `${distance}px`,
    "--enter-scale": scale,
    "--enter-blur": `${blur}px`,
    "--enter-duration": `${duration}s`,
    "--enter-delay": `${delay}s`,
    "--enter-stagger": `${stagger}s`,
    "--enter-ease": EASES[ease],
  } as CSSProperties;

  return (
    <div
      className={cn(
        stagger > 0
          ? [
              blur > 0
                ? "motion-safe:*:animate-enter-blur"
                : "motion-safe:*:animate-enter",
              "*:nth-2:[--enter-i:1] *:nth-3:[--enter-i:2] *:nth-4:[--enter-i:3] *:nth-5:[--enter-i:4] *:nth-6:[--enter-i:5] *:nth-7:[--enter-i:6] *:nth-8:[--enter-i:7]",
            ]
          : ANIMATIONS[
              `${blur > 0 ? "blur" : "plain"}-${wipe ? "wipe" : "still"}`
            ],
        className,
      )}
      style={style}
    >
      {children}
    </div>
  );
}

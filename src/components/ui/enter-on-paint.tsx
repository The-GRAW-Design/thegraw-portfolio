import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/utils/cn";

/** The site's GSAP eases as their CSS curves (`globals.css`). */
const EASES = {
  expo: "var(--ease-expo)",
  out: "var(--ease-power3)",
} as const;

/** The entrance of the element itself, by blur and wipe, and where it plays. */
const ANIMATIONS = {
  always: {
    "plain-still": "motion-safe:animate-enter",
    "blur-still": "motion-safe:animate-enter-blur",
    "plain-wipe": "motion-safe:animate-enter-wipe",
    "blur-wipe": "motion-safe:animate-enter-blur-wipe",
  },
  phone: {
    "plain-still": "max-lg:motion-safe:animate-enter",
    "blur-still": "max-lg:motion-safe:animate-enter-blur",
    "plain-wipe": "max-lg:motion-safe:animate-enter-wipe",
    "blur-wipe": "max-lg:motion-safe:animate-enter-blur-wipe",
  },
} as const;

/** Each child enters on its own, up to 8. */
const STAGGERED = {
  "plain-still":
    "motion-safe:*:animate-enter *:nth-2:[--enter-i:1] *:nth-3:[--enter-i:2] *:nth-4:[--enter-i:3] *:nth-5:[--enter-i:4] *:nth-6:[--enter-i:5] *:nth-7:[--enter-i:6] *:nth-8:[--enter-i:7]",
  "blur-still":
    "motion-safe:*:animate-enter-blur *:nth-2:[--enter-i:1] *:nth-3:[--enter-i:2] *:nth-4:[--enter-i:3] *:nth-5:[--enter-i:4] *:nth-6:[--enter-i:5] *:nth-7:[--enter-i:6] *:nth-8:[--enter-i:7]",
} as const;

export type EnterOnPaintOptions = {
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
  /** Seconds between its children, which then enter one by one. */
  stagger?: number;
  /** Soft mask that uncovers it from the bottom as it rises (no stagger). */
  wipe?: boolean;
  /** `phone`: only in the mobile layout, where it is on the first screen. */
  when?: keyof typeof ANIMATIONS;
};

/**
 * The entrance of `AnimatedContent` (rise, zoom, blur and wipe) in CSS, so
 * it plays as the page paints instead of once the scripts have run: for
 * what the first screen shows, whose largest image the browser times as the
 * page's main content (LCP). Off when motion is reduced. The classes and
 * variables to put on the element.
 */
export function enterOnPaint({
  distance = 100,
  scale = 1,
  blur = 0,
  duration = 0.8,
  delay = 0,
  ease = "out",
  stagger = 0,
  wipe = false,
  when = "always",
}: EnterOnPaintOptions) {
  const kind =
    `${blur > 0 ? "blur" : "plain"}-${wipe ? "wipe" : "still"}` as const;
  const className =
    stagger > 0 && !wipe
      ? STAGGERED[blur > 0 ? "blur-still" : "plain-still"]
      : ANIMATIONS[when][kind];
  const style = {
    "--enter-y": `${distance}px`,
    "--enter-scale": scale,
    "--enter-blur": `${blur}px`,
    "--enter-duration": `${duration}s`,
    "--enter-delay": `${delay}s`,
    "--enter-stagger": `${stagger}s`,
    "--enter-ease": EASES[ease],
  } as CSSProperties;
  return { className, style };
}

type EnterOnPaintProps = Omit<EnterOnPaintOptions, "when"> & {
  children: ReactNode;
  className?: string;
};

/** A block that enters as the page paints (see `enterOnPaint`). */
export function EnterOnPaint({
  children,
  className,
  ...options
}: EnterOnPaintProps) {
  const paint = enterOnPaint(options);
  return (
    <div className={cn(paint.className, className)} style={paint.style}>
      {children}
    </div>
  );
}

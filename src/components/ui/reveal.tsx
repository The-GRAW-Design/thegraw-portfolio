"use client";

import type { ReactNode } from "react";
import { EnterOnPaint, enterOnPaint } from "@/components/ui/enter-on-paint";
import {
  AnimatedContent,
  type AnimatedContentWipe,
} from "@/components/ui/react-bits/animated-content";
import { DESKTOP_QUERY } from "@/constants/breakpoints";
import { DURATION, EASE } from "@/lib/gsap";
import { cn } from "@/utils/cn";

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Delay between `[data-reveal]` children. */
  stagger?: number;
  /** Horizontal instead of vertical entrance. */
  axis?: "x" | "y";
  /** Soft mask that uncovers the block as it rises (images). */
  wipe?: AnimatedContentWipe;
  /** Starting blur in px, sharpening as it comes in. */
  blur?: number;
  /** Seconds before it starts, e.g. to follow a neighbor. */
  delay?: number;
  /**
   * On the first screen: enters as the page paints, in CSS, instead of once
   * the scripts run and see it (the block itself, blur and "up" wipe only);
   * `phone`: only in the mobile layout, on scroll in the desktop one.
   */
  onPaint?: boolean | "phone";
};

/** Rise of the entrance, in px. */
const DISTANCE = 56;

/**
 * Fades `[data-reveal]` children (or the block itself) in with an offset
 * when it scrolls into view (React Bits AnimatedContent).
 */
export function Reveal({
  children,
  className,
  stagger = 0.12,
  axis = "y",
  wipe = "none",
  blur = 0,
  delay = 0,
  onPaint = false,
}: RevealProps) {
  const paint = {
    distance: DISTANCE,
    duration: DURATION.enterSlow,
    ease: "expo",
    delay,
    blur,
    wipe: wipe === "up",
  } as const;

  if (onPaint === true)
    return (
      <EnterOnPaint {...paint} className={className}>
        {children}
      </EnterOnPaint>
    );

  const onPhone =
    onPaint === "phone" && enterOnPaint({ ...paint, when: "phone" });

  return (
    <AnimatedContent
      selector="[data-reveal]"
      direction={axis === "x" ? "horizontal" : "vertical"}
      distance={DISTANCE}
      duration={DURATION.enterSlow}
      ease={EASE.expo}
      delay={delay}
      stagger={stagger}
      wipe={wipe}
      blur={blur}
      threshold={0.15}
      media={onPhone ? DESKTOP_QUERY : undefined}
      className={cn(
        onPhone && ["max-lg:visible", onPhone.className],
        className,
      )}
      style={onPhone ? onPhone.style : undefined}
    >
      {children}
    </AnimatedContent>
  );
}

"use client";

import { useRef, useState } from "react";
import { SplitReveal } from "@/components/ui/split-reveal";
import {
  HERO_WORD_DELAYS,
  heroWaitsForScroll,
} from "@/features/hero-sword/utils/intro";
import { useHeroDrift } from "@/features/hero-sword/hooks/use-hero-drift";
import { HERO_REVEAL_SCROLL } from "@/features/hero-sword/utils/reveal";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";

type HeroLinesProps = {
  lines: readonly [string, string];
  /** The section that rises over the hero: the lines hide under it. */
  coveredBy: string;
};

/**
 * Desktop: the hero's two lines side by side (Figma "Frame 35075", at y 659),
 * over the sword, as Figma "Group 34966" stacks them. The 3D sword is a
 * fixed layer over the whole hero stack (it flies on to "Projetos"), so the
 * lines get a fixed layer of their own just above it, cut off where the cover
 * has risen over the hero. They come in with the headline (`HeroWords`).
 */
export function HeroLines({ lines, coveredBy }: HeroLinesProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  // They drift up with the headline as the cover rises (inside the clip).
  const driftRef = useRef<HTMLDivElement>(null);
  useHeroDrift(driftRef, coveredBy);
  // Decided once per visit of the home; the markup is the same either way.
  const [onScroll] = useState(heroWaitsForScroll);
  const delays = HERO_WORD_DELAYS[onScroll ? "scroll" : "load"];
  const reveal = onScroll
    ? { revealAt: HERO_REVEAL_SCROLL }
    : { trigger: "load" as const };

  // Only the part of the screen the hero still shows keeps the lines.
  useGSAP(() => {
    const layer = layerRef.current;
    const cover = document.querySelector<HTMLElement>(coveredBy);
    if (!layer || !cover) return;
    const clip = () => {
      const height = layer.offsetHeight;
      const hidden = Math.min(
        height,
        height - cover.getBoundingClientRect().top,
      );
      layer.style.clipPath = hidden > 0 ? `inset(0 0 ${hidden}px 0)` : "";
    };
    const trigger = ScrollTrigger.create({
      trigger: cover,
      start: "top bottom",
      end: "top top",
      onUpdate: clip,
      onToggle: clip,
      onRefresh: clip,
    });
    clip();
    return () => {
      trigger.kill();
      layer.style.clipPath = "";
    };
  });

  return (
    <div
      ref={layerRef}
      className="pointer-events-none fixed inset-x-0 top-0 z-31 h-lvh font-flex text-strap font-medium whitespace-nowrap text-white-graw uppercase max-lg:hidden"
    >
      <div ref={driftRef} className="absolute inset-0">
        <SplitReveal
          split="lines"
          {...reveal}
          delay={delays[1]}
          className="absolute top-659 left-279.5"
        >
          {lines[0]}
        </SplitReveal>
        <SplitReveal
          split="lines"
          {...reveal}
          delay={delays[2]}
          className="absolute top-659 left-1060.5"
        >
          {lines[1]}
        </SplitReveal>
      </div>
    </div>
  );
}

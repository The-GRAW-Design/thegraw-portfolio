"use client";

import { useRef, useState } from "react";
import { SplitReveal } from "@/components/ui/split-reveal";
import {
  HERO_WORD_DELAYS,
  heroWaitsForScroll,
} from "@/features/hero-sword/utils/intro";
import {
  HERO_WORDS_DRIFT,
  useHeroDrift,
} from "@/features/hero-sword/hooks/use-hero-drift";
import { HERO_REVEAL_SCROLL } from "@/features/hero-sword/utils/reveal";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";

type HeroLinesProps = {
  /** The second line, "há 5 anos ajudamos marcas a crescer". */
  line: string;
  /** The section that rises over the hero: the lines hide under it. */
  coveredBy: string;
};

/**
 * Desktop: the hero's second line (Figma "Frame 35075", at x 1060.5, y 659)
 * over the sword; the first one stays under it, in the hero (asked on
 * 2026-11-29). The 3D sword is a fixed layer over the whole hero stack (it
 * flies on to "Projetos"), so this line gets a fixed layer of its own just
 * above it, cut off at the edge rising over the hero (`HeroReveal`). It
 * comes in with the headline and moves with the hero's words (`HeroWords`).
 */
export function HeroLines({ line, coveredBy }: HeroLinesProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  // It climbs with the hero's words as the cover rises (inside the clip).
  const driftRef = useRef<HTMLDivElement>(null);
  useHeroDrift(driftRef, coveredBy, HERO_WORDS_DRIFT);
  // Decided once per visit of the home; the markup is the same either way.
  const [onScroll] = useState(heroWaitsForScroll);
  const delays = HERO_WORD_DELAYS[onScroll ? "scroll" : "load"];
  const reveal = onScroll
    ? { revealAt: HERO_REVEAL_SCROLL }
    : { trigger: "load" as const };

  // Only the part of the screen the hero still shows keeps the line: it is
  // cut off at the rising edge (the clip of the page coming over the hero,
  // whose "Projetos" may sit above that edge while it comes).
  useGSAP(() => {
    const layer = layerRef.current;
    const cover = document.querySelector<HTMLElement>(coveredBy);
    if (!layer || !cover) return;
    const edge = cover.closest<HTMLElement>("[data-reveal-clip]") ?? cover;
    const paint = () => {
      const height = layer.offsetHeight;
      const top = edge.getBoundingClientRect().top;
      const hidden = Math.min(height, height - top);
      layer.style.clipPath = hidden > 0 ? `inset(0 0 ${hidden}px 0)` : "";
    };
    const trigger = ScrollTrigger.create({
      trigger: edge,
      start: "top bottom",
      end: "top top",
      onUpdate: paint,
      onToggle: paint,
      onRefresh: paint,
    });
    paint();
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
          delay={delays[2]}
          className="absolute top-659 left-1060.5"
        >
          {line}
        </SplitReveal>
      </div>
    </div>
  );
}

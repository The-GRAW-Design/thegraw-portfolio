"use client";

import { useRef, useState } from "react";
import { SplitReveal } from "@/components/ui/split-reveal";
import {
  HERO_WORD_DELAYS,
  heroWaitsForScroll,
} from "@/features/hero-sword/utils/intro";
import {
  HERO_COVER_SHADOW,
  HERO_COVER_SHADOW_BAND,
  HERO_WORDS_DRIFT,
  useHeroDrift,
  useHeroShade,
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
 * above it, cut off where the cover has risen over the hero. It comes in
 * with the headline and moves with the hero's words (`HeroWords`).
 */
export function HeroLines({ line, coveredBy }: HeroLinesProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  // It climbs with the hero's words as the cover rises (inside the clip),
  // and darkens with the hero (its shade does not reach this layer).
  const driftRef = useRef<HTMLDivElement>(null);
  useHeroDrift(driftRef, coveredBy, HERO_WORDS_DRIFT);
  useHeroShade(driftRef, coveredBy, "filter");
  // Decided once per visit of the home; the markup is the same either way.
  const [onScroll] = useState(heroWaitsForScroll);
  const delays = HERO_WORD_DELAYS[onScroll ? "scroll" : "load"];
  const reveal = onScroll
    ? { revealAt: HERO_REVEAL_SCROLL }
    : { trigger: "load" as const };

  // Only the part of the screen the hero still shows keeps the line, and
  // the shadow the cover casts just above its edge darkens it like the hero
  // under it (that shadow sits below this layer): a mask fading it as much.
  useGSAP(() => {
    const layer = layerRef.current;
    const cover = document.querySelector<HTMLElement>(coveredBy);
    if (!layer || !cover) return;
    const shadow = document.querySelector<HTMLElement>(HERO_COVER_SHADOW_BAND);
    const paint = () => {
      const height = layer.offsetHeight;
      const top = cover.getBoundingClientRect().top;
      const hidden = Math.min(height, height - top);
      layer.style.clipPath = hidden > 0 ? `inset(0 0 ${hidden}px 0)` : "";
      const band = shadow?.offsetHeight ?? 0;
      const mask =
        band > 0 && top - band < height && top > 0
          ? `linear-gradient(#000 ${(top - band).toFixed(1)}px, rgb(0 0 0 / ${1 - HERO_COVER_SHADOW}) ${top.toFixed(1)}px)`
          : "";
      layer.style.maskImage = mask;
      layer.style.setProperty("-webkit-mask-image", mask);
    };
    const trigger = ScrollTrigger.create({
      trigger: cover,
      // From the moment the shadow above the cover can reach the screen.
      start: () => `top bottom+=${shadow?.offsetHeight ?? 0}`,
      end: "top top",
      onUpdate: paint,
      onToggle: paint,
      onRefresh: paint,
    });
    paint();
    return () => {
      trigger.kill();
      layer.style.clipPath = "";
      layer.style.maskImage = "";
      layer.style.removeProperty("-webkit-mask-image");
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

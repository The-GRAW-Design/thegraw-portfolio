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

type HeroWordsProps = {
  title: string;
  lines: readonly [string, string];
  /** The section that rises over the hero: the words drift up with it. */
  coveredBy: string;
};

/**
 * The home headline and its lines (Figma "Desktop - 2" / "Mobile - home").
 * On desktop the title spans the screen above the sword and the first line
 * sits under the sword, at y 659; the second goes over the sword in a layer
 * of its own (`HeroLines`), so it shows here on phones only. When the site
 * opens on the home, on desktop, they wait for the first scroll (the hero shows its
 * background alone until then); otherwise (back from another page, or on
 * phones) they rise on load as the knight forms.
 */
export function HeroWords({ title, lines, coveredBy }: HeroWordsProps) {
  const wordsRef = useRef<HTMLDivElement>(null);
  useHeroDrift(wordsRef, coveredBy, HERO_WORDS_DRIFT);
  // Decided once per visit of the home; the markup is the same either way.
  const [onScroll] = useState(heroWaitsForScroll);
  const delays = HERO_WORD_DELAYS[onScroll ? "scroll" : "load"];
  const reveal = onScroll
    ? { revealAt: HERO_REVEAL_SCROLL }
    : { trigger: "load" as const };

  return (
    // Desktop: a box over the whole hero, so the headline keeps its place and
    // the words can drift as one.
    <div
      ref={wordsRef}
      className="absolute top-[23.36svh] left-14 flex w-[calc(var(--mobile)*305)] flex-col gap-25 lg:inset-0 lg:block lg:w-auto"
    >
      <SplitReveal
        as="h1"
        split="chars"
        {...reveal}
        delay={delays[0]}
        className="font-gothic text-headline-sm uppercase lg:absolute lg:inset-x-0 lg:top-302 lg:text-center lg:text-headline-wide lg:whitespace-nowrap"
      >
        {title}
      </SplitReveal>
      <SplitReveal
        split="lines"
        {...reveal}
        delay={delays[1]}
        className="w-192 font-flex text-strap uppercase lg:absolute lg:top-659 lg:left-279.5 lg:w-auto lg:font-medium lg:whitespace-nowrap"
      >
        {lines[0]}
      </SplitReveal>
      <SplitReveal
        split="lines"
        {...reveal}
        delay={delays[2]}
        className="w-193 font-flex text-strap uppercase lg:hidden"
      >
        {lines[1]}
      </SplitReveal>
    </div>
  );
}

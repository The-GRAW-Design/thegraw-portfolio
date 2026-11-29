"use client";

import { useState } from "react";
import { SplitReveal } from "@/components/ui/split-reveal";
import {
  HERO_WORD_DELAYS,
  heroWaitsForScroll,
} from "@/features/hero-sword/utils/intro";
import { HERO_REVEAL_SCROLL } from "@/features/hero-sword/utils/reveal";

type HeroWordsProps = {
  title: string;
  lines: readonly [string, string];
};

/**
 * The home headline and, on phones, its two lines (Figma "Desktop - 2" /
 * "Mobile - home"). On desktop the title spans the screen above the sword;
 * the two lines go over the sword in a layer of their own (`HeroLines`).
 * When the site opens
 * on the home, on desktop, they wait for the first scroll (the hero shows its
 * background alone until then); otherwise (back from another page, or on
 * phones) they rise on load as the knight forms.
 */
export function HeroWords({ title, lines }: HeroWordsProps) {
  // Decided once per visit of the home; the markup is the same either way.
  const [onScroll] = useState(heroWaitsForScroll);
  const delays = HERO_WORD_DELAYS[onScroll ? "scroll" : "load"];
  const reveal = onScroll
    ? { revealAt: HERO_REVEAL_SCROLL }
    : { trigger: "load" as const };

  return (
    <div className="absolute top-[23.36svh] left-14 flex w-[calc(var(--mobile)*305)] flex-col gap-25 lg:contents">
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
        className="w-192 font-flex text-strap uppercase lg:hidden"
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

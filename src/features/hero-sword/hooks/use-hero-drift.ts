"use client";

import type { RefObject } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * While "Projetos" rises over it, the hero sinks under it like the footer
 * comes out from under the page, the other way round: it climbs at half the
 * scroll speed (the footer's `UnderReveal` lag), asked on 2026-11-29.
 */
export const HERO_COVER_LAG = 0.5;

/**
 * Its words climb a little more on top of that (asked on 2026-11-29:
 * "subir um pouquinho também", then "um pouco mais": 0.08 became 0.16).
 */
export const HERO_WORDS_DRIFT = 0.16;

/**
 * Moves `ref` up by `amount` screen heights, tied to the scroll, from the
 * moment the cover (`coveredBy`) comes in at the bottom of the screen until
 * it reaches the top. Not with reduced motion.
 */
export function useHeroDrift(
  ref: RefObject<HTMLElement | null>,
  coveredBy: string,
  amount: number,
) {
  useGSAP(
    () => {
      const target = ref.current;
      const cover = document.querySelector<HTMLElement>(coveredBy);
      if (!target || !cover) return;
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to(target, {
          y: () => -window.innerHeight * amount,
          ease: "none",
          scrollTrigger: {
            trigger: cover,
            start: "top bottom",
            end: "top top",
            // Lenis already smooths the scroll; the hero keeps pace with
            // the cover.
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      });
      return () => media.revert();
    },
    { dependencies: [coveredBy, amount] },
  );
}

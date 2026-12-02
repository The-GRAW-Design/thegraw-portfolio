"use client";

import type { RefObject } from "react";
import { gsap, type ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * The hero's words climb a little while "Projetos" rises over the still
 * hero, in screen heights (asked on 2026-11-29: "subir um pouquinho também",
 * then "um pouco mais": 0.08 became 0.16).
 */
export const HERO_WORDS_DRIFT = 0.16;

/** Tied to the scroll while the cover goes from the bottom to the top. */
function withCover(cover: HTMLElement): ScrollTrigger.Vars {
  return {
    trigger: cover,
    start: "top bottom",
    end: "top top",
    // Lenis already smooths the scroll; the hero keeps pace with the cover.
    scrub: true,
    invalidateOnRefresh: true,
  };
}

/**
 * Moves `ref` up by `amount` screen heights as the cover (`coveredBy`) rises
 * over the hero. Not with reduced motion.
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
          scrollTrigger: withCover(cover),
        });
      });
      return () => media.revert();
    },
    { dependencies: [coveredBy, amount] },
  );
}

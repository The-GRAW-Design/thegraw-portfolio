"use client";

import type { RefObject } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * How far the hero's words rise while the cover slides over the hero, in
 * screen heights (asked on 2026-11-29: "subir um pouquinho também", then
 * "um pouco mais": 0.08 became 0.16).
 */
const DRIFT = 0.16;

/**
 * The hero holds still while "Projetos" (`coveredBy`) rises over it; its
 * words drift up a little with it, tied to the scroll, from the moment the
 * cover comes in at the bottom until it reaches the top. Not with reduced
 * motion.
 */
export function useHeroDrift(
  ref: RefObject<HTMLElement | null>,
  coveredBy: string,
) {
  useGSAP(
    () => {
      const target = ref.current;
      const cover = document.querySelector<HTMLElement>(coveredBy);
      if (!target || !cover) return;
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to(target, {
          y: () => -window.innerHeight * DRIFT,
          ease: "none",
          scrollTrigger: {
            trigger: cover,
            start: "top bottom",
            end: "top top",
            // Lenis already smooths the scroll; the words keep pace with
            // the cover.
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      });
      return () => media.revert();
    },
    { dependencies: [coveredBy] },
  );
}

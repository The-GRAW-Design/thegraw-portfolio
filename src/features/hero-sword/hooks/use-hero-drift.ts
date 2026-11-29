"use client";

import type { RefObject } from "react";
import { gsap, type ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * The hero's words climb a little while "Projetos" rises over the still
 * hero, in screen heights (asked on 2026-11-29: "subir um pouquinho também",
 * then "um pouco mais": 0.08 became 0.16).
 */
export const HERO_WORDS_DRIFT = 0.16;

/**
 * How dark the hero gets once "Projetos" has covered it: it sinks into the
 * shade as the page passes over it (asked on 2026-11-29: "essa sensação de
 * passando por cima melhor"; the hero itself stays still).
 */
export const HERO_SHADE = 0.6;

/**
 * The shadow "Projetos" casts on the hero just above its top edge: the band
 * that draws it (in the hero stack) and how dark it gets at the edge (its
 * class `from-black/55`).
 */
export const HERO_COVER_SHADOW_BAND = "[data-hero-cover-shadow]";
export const HERO_COVER_SHADOW = 0.55;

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

/**
 * Darkens `ref` toward `HERO_SHADE` as the cover rises over the hero: a
 * black layer fades in (`overlay`), or, for what sits outside the hero (the
 * line over the sword), its brightness drops by the same amount (`filter`).
 */
export function useHeroShade(
  ref: RefObject<HTMLElement | null>,
  coveredBy: string,
  mode: "overlay" | "filter",
) {
  useGSAP(
    () => {
      const target = ref.current;
      const cover = document.querySelector<HTMLElement>(coveredBy);
      if (!target || !cover) return;
      if (mode === "overlay")
        gsap.fromTo(
          target,
          { opacity: 0 },
          {
            opacity: HERO_SHADE,
            ease: "none",
            scrollTrigger: withCover(cover),
          },
        );
      else
        gsap.fromTo(
          target,
          { filter: "brightness(1)" },
          {
            filter: `brightness(${1 - HERO_SHADE})`,
            ease: "none",
            scrollTrigger: withCover(cover),
          },
        );
    },
    { dependencies: [coveredBy, mode] },
  );
}

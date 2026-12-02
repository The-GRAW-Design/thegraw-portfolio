"use client";

import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * How fast the incoming page moves while its edge rises, as a share of the
 * scroll: likova.space's photos move about 13% as much as their edge.
 */
const REVEAL_DRIFT = 0.13;
/**
 * How late it catches up with the scroll's own speed, which it reaches as
 * its edge gets to the top (no jolt where the reveal ends): higher is later.
 */
const REVEAL_CATCH_UP = 4;

/**
 * Where the incoming page sits against its own place (in screen heights,
 * ≤ 0: above it), with its edge `edge` screen heights from the top (1 at the
 * bottom, 0 at the top). Its speed grows from `REVEAL_DRIFT` of the scroll
 * to all of it.
 */
function revealOffset(edge: number) {
  const power = REVEAL_CATCH_UP + 1;
  const travel =
    REVEAL_DRIFT * edge +
    ((1 - REVEAL_DRIFT) / power) * (1 - Math.pow(1 - edge, power));
  return travel - edge;
}

type HeroRevealProps = {
  /** "Projetos" (`data-hero-cover`) and what follows it. */
  children: ReactNode;
};

/**
 * The page that comes over the still hero, the way likova.space goes from
 * its building to the man with the suitcase (asked on 2026-12-02): the
 * hero holds still while an edge rises over it from the bottom of the
 * screen, and above that edge the next page ("Projetos" and the cases) is
 * already almost in its place, barely moving, as if uncovered. It catches
 * up with the scroll as the edge reaches the top. The box clips what it
 * holds at its own top (`data-reveal-clip`: the header and the hero's line
 * over the sword read that edge). Without motion the page just scrolls up.
 */
export function HeroReveal({ children }: HeroRevealProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      let edge = 0;
      // While the page measures its triggers, the page sits in its own
      // place (the cases' lock and everything below measure from it). It
      // only moves while its edge is on screen: triggers made later (the
      // hero grain's, once its picture is ready) measure it in place too.
      let measuring = false;
      const paint = () => {
        if (measuring || edge <= 0 || edge >= 1) {
          inner.style.transform = "";
          return;
        }
        const y = revealOffset(edge) * window.innerHeight;
        inner.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      };

      const trigger = ScrollTrigger.create({
        trigger: outer,
        start: "top bottom",
        end: "top top",
        onUpdate: (self) => {
          edge = 1 - self.progress;
          paint();
        },
      });
      const onRefreshInit = () => {
        measuring = true;
        paint();
      };
      const onRefresh = () => {
        measuring = false;
        edge = 1 - trigger.progress;
        paint();
      };
      ScrollTrigger.addEventListener("refreshInit", onRefreshInit);
      ScrollTrigger.addEventListener("refresh", onRefresh);
      onRefresh();

      return () => {
        ScrollTrigger.removeEventListener("refreshInit", onRefreshInit);
        ScrollTrigger.removeEventListener("refresh", onRefresh);
        trigger.kill();
        inner.style.transform = "";
      };
    });
    return () => media.revert();
  });

  return (
    <div
      ref={outerRef}
      data-reveal-clip
      className="relative z-10 overflow-clip"
    >
      <div ref={innerRef}>{children}</div>
    </div>
  );
}

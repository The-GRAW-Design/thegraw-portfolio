"use client";

import { useRef } from "react";
import {
  STUDIO_FOUNDATIONS_DITHER,
  STUDIO_PILLARS_DITHER,
  STUDIO_PURPOSE_DITHER,
} from "@/constants/dither";
import { STUDIO_PAGE } from "@/constants/pages";
import { STUDIO_PANEL_VIDEOS } from "@/constants/studio";
import { LoopVideo } from "@/components/ui/loop-video";
import { DitherImage } from "@/features/dither-image";
import { usePanelLock } from "@/hooks/use-panel-lock";
import { EASE, gsap } from "@/lib/gsap";
import { cn } from "@/utils/cn";

const DITHER = {
  purpose: STUDIO_PURPOSE_DITHER,
  pillars: STUDIO_PILLARS_DITHER,
  foundations: STUDIO_FOUNDATIONS_DITHER,
} as const;

/** Seconds the edge takes to cross the screen to the next panel. */
const SLIDE = 1.1;
/**
 * How far the incoming panel moves while its edge crosses the screen, as a
 * share of its width: likova.space's photos move about 13% as much as their
 * edge, so they look already there, uncovered.
 */
const FACE_DRIFT = 13;
/**
 * Where a panel waits while another one is on screen: off to the right,
 * clear of the edge (one just touching it still counts as on screen, and
 * its picture would keep playing).
 */
const PARKED = 110;
/** How far a panel's words rise as they come in, in px. */
const WORDS_RISE = 60;

/**
 * Site 2.0 studio "Propósito", "Pilares" and "Fundamentos" (Figma frames
 * 35052/35053/35054; each block keeps its own frame's place). When they reach
 * the top of the screen the page locks there (`usePanelLock`): each scroll,
 * swipe or arrow key goes to the next panel the way the home hero gives way
 * to "Projetos", sideways (likova.space, asked on 2026-12-02): the panel on
 * screen holds still while an edge crosses it from the right, and behind
 * that edge the next panel is already almost in place, barely moving; going
 * back, the edge runs back to the right. The words rise once the panel is
 * in. Past the first or the last panel the page scrolls on. Without motion
 * the panels stack.
 */
export function StudioPillars() {
  const rootRef = useRef<HTMLElement>(null);
  const sections = STUDIO_PAGE.sections;

  usePanelLock(rootRef, {
    count: sections.length,
    query: "(prefers-reduced-motion: no-preference)",
    setup: (root) => {
      const panels = gsap.utils.toArray<HTMLElement>("[data-block]", root);
      const faces = panels.map((panel) =>
        panel.querySelector<HTMLElement>("[data-face]"),
      );
      const words = panels.map((panel) =>
        gsap.utils.toArray<HTMLElement>("[data-text]", panel),
      );
      const shown = panels.map(() => false);

      // The first panel in place; the others wait off to the right, where
      // their grain sleeps (it only renders on screen).
      panels.forEach((panel, index) =>
        gsap.set(panel, {
          visibility: "visible",
          xPercent: index === 0 ? 0 : PARKED,
          zIndex: index === 0 ? 1 : 0,
        }),
      );
      gsap.set(words.flat(), { autoAlpha: 0, y: WORDS_RISE });
      const showWords = (panel: number, delay = 0) => {
        shown[panel] = true;
        gsap.to(words[panel], {
          autoAlpha: 1,
          y: 0,
          duration: 1,
          delay,
          ease: EASE.expo,
          stagger: 0.08,
          overwrite: true,
        });
      };
      const hideWords = (panel: number) => {
        shown[panel] = false;
        gsap.to(words[panel], {
          autoAlpha: 0,
          y: WORDS_RISE,
          duration: 0.35,
          ease: EASE.out,
          overwrite: true,
        });
      };

      const OPEN = "inset(0% 0% 0% 0%)";
      const SHUT = "inset(0% 0% 0% 100%)";
      return {
        onLock: (index) => {
          if (!shown[index]) showWords(index, 0.15);
        },
        move: (to, from, done) => {
          hideWords(from);
          // Forward, the next panel comes over the still one; back, the
          // panel on screen draws back off the still previous one.
          const forward = to > from;
          const moving = forward ? to : from;
          const still = forward ? from : to;
          gsap.set(panels[still], { xPercent: 0, zIndex: 1 });
          gsap.set(panels[moving], { xPercent: 0, zIndex: 2 });
          gsap
            .timeline({
              defaults: { duration: SLIDE, ease: EASE.inOut },
              onComplete: () => {
                // Done: the panel left behind waits off screen again.
                gsap.set(panels[from], { xPercent: PARKED, zIndex: 0 });
                gsap.set(panels[to], { zIndex: 1 });
                gsap.set(panels, { clearProps: "clipPath" });
                gsap.set(faces, { xPercent: 0 });
                showWords(to);
                done();
              },
            })
            .fromTo(
              panels[moving],
              { clipPath: forward ? SHUT : OPEN },
              { clipPath: forward ? OPEN : SHUT },
            )
            .fromTo(
              faces[moving],
              { xPercent: forward ? FACE_DRIFT : 0 },
              { xPercent: forward ? 0 : FACE_DRIFT },
              0,
            );
        },
      };
    },
  });

  return (
    <section
      ref={rootRef}
      data-header-theme="light"
      className="relative h-lvh overflow-hidden bg-black-graw text-white-graw motion-reduce:h-auto max-sm:min-h-640"
    >
      {/* The panels lie on top of each other, the first one in view. */}
      <div className="relative h-full motion-reduce:h-auto">
        {sections.map((section, index) => {
          const video = STUDIO_PANEL_VIDEOS[section.id];
          return (
            <div
              key={section.id}
              data-block={section.id}
              className={cn(
                "absolute inset-0 overflow-hidden motion-reduce:relative motion-reduce:h-svh",
                index > 0 && "invisible motion-reduce:visible",
              )}
            >
              <div data-face className="absolute inset-0">
                {/* The client's looping video of the artwork where there is
                  one; otherwise the dithered image. */}
                {video ? (
                  <LoopVideo {...video} />
                ) : (
                  <DitherImage {...DITHER[section.id]} animation="scroll" />
                )}

                {/* Phones: title over text at the panel's left; desktop: the
                title at x 251 and the text on its own column, at the row's
                place in the panel's Figma frame. */}
                <div
                  className={cn(
                    "absolute left-15 flex w-324 flex-col gap-16 lg:contents",
                    section.mobileClassName,
                  )}
                >
                  <h2
                    data-text
                    className={cn(
                      "font-gothic text-pillar-sm uppercase lg:absolute lg:left-251 lg:z-10 lg:text-together",
                      section.className,
                    )}
                  >
                    {section.heading}
                  </h2>
                  <div
                    data-text
                    className={cn(
                      "font-flex text-pillar-copy-sm lg:absolute lg:z-10 lg:w-550 lg:text-together-copy",
                      section.className,
                      section.textClassName,
                    )}
                  >
                    {"items" in section ? (
                      <ul className="flex flex-col gap-20 lg:gap-54">
                        {section.items.map((item) => (
                          <li key={item.label}>
                            <strong className="font-bold">{item.label}</strong>{" "}
                            {item.text}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>{section.body}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

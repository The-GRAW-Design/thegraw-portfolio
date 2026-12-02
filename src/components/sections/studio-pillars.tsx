"use client";

import { useRef } from "react";
import {
  STUDIO_FOUNDATIONS_DITHER,
  STUDIO_PILLARS_DITHER,
  STUDIO_PURPOSE_DITHER,
} from "@/constants/dither";
import { STUDIO_PAGE } from "@/constants/pages";
import { DitherImage } from "@/features/dither-image";
import { usePanelLock } from "@/hooks/use-panel-lock";
import { EASE, gsap } from "@/lib/gsap";
import { cn } from "@/utils/cn";

const DITHER = {
  purpose: STUDIO_PURPOSE_DITHER,
  pillars: STUDIO_PILLARS_DITHER,
  foundations: STUDIO_FOUNDATIONS_DITHER,
} as const;

/** Seconds a slide to the next panel takes. */
const SLIDE = 1;
/** A panel's background scale as it slides in (1 once it has locked). */
const BACKGROUND_ZOOM = 1.12;
/** How far a panel's words rise as they come in, in px. */
const WORDS_RISE = 60;

/**
 * Site 2.0 studio "Propósito", "Pilares" and "Fundamentos" (Figma frames
 * 35052/35053/35054, laid side by side in a strip; each block keeps its own
 * frame's place). When the strip reaches the top of the screen the page locks
 * there (`usePanelLock`): each scroll, swipe or arrow key slides to the next
 * panel, which locks in place (its background easing out of a slight zoom
 * into its Figma framing) before its words rise. Past the first or the last
 * panel the page scrolls on. Without motion the panels stack.
 */
export function StudioPillars() {
  const rootRef = useRef<HTMLElement>(null);
  const sections = STUDIO_PAGE.sections;

  usePanelLock(rootRef, {
    count: sections.length,
    query: "(prefers-reduced-motion: no-preference)",
    setup: (root) => {
      const track = root.querySelector<HTMLElement>("[data-track]");
      if (!track) return null;
      const panels = gsap.utils.toArray<HTMLElement>("[data-block]", root);
      const words = panels.map((panel) =>
        gsap.utils.toArray<HTMLElement>("[data-text]", panel),
      );
      const backgrounds = panels.map((panel) =>
        panel.querySelector<HTMLElement>("[data-bg]"),
      );
      const count = panels.length;
      const shown = panels.map(() => false);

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

      return {
        onLock: (index) => {
          if (!shown[index]) showWords(index, 0.15);
        },
        move: (to, from, done) => {
          hideWords(from);
          gsap.fromTo(
            backgrounds[to],
            { scale: BACKGROUND_ZOOM },
            { scale: 1, duration: SLIDE + 0.4, ease: EASE.expo },
          );
          gsap.to(track, {
            xPercent: -(100 / count) * to,
            duration: SLIDE,
            ease: EASE.inOut,
            overwrite: true,
            // Locked in place: now the words come in.
            onComplete: () => {
              showWords(to);
              done();
            },
          });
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
      <div
        data-track
        className="flex h-full w-[300%] will-change-transform motion-reduce:w-full motion-reduce:flex-col"
      >
        {sections.map((section) => (
          <div
            key={section.id}
            data-block={section.id}
            className="relative h-full w-1/3 shrink-0 overflow-hidden motion-reduce:h-svh motion-reduce:w-full"
          >
            {/* Pixelated while it zooms: no colors between the dither's. */}
            <div
              data-bg
              className="absolute inset-0 [&_canvas]:[image-rendering:pixelated]"
            >
              <DitherImage {...DITHER[section.id]} animation="scroll" />
            </div>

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
        ))}
      </div>
    </section>
  );
}

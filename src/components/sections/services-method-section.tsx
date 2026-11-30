"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import { SplitReveal } from "@/components/ui/split-reveal";
import {
  METHOD_STEPS,
  SERVICE_OFFER,
  SERVICE_TEXT_SWAP,
  SERVICES_PAGE,
} from "@/constants/services";
import { useMediaQuery } from "@/hooks/use-media-query";
import { EASE, gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import type { ServiceId } from "@/types/project";
import { cn } from "@/utils/cn";
import { DESKTOP_QUERY } from "@/constants/breakpoints";

type ServicesMethodSectionProps = {
  /** The selected service: the rows show its texts. */
  active: ServiceId;
  /** The repeat of the page start at the end of the loop. */
  copy?: boolean;
};

const MOTION = "(prefers-reduced-motion: no-preference)";
/** Phones: how long a row takes to open or close, in ms. */
const PANEL_MS = 500;

/**
 * Figma "Services" 2.0 states, under the projects: "Como fazemos?",
 * "Metodologia" and "Idealização" at the left (x 86), the selected service's
 * text at x 1190 (24px, centred on its title), a #3C3C3C rule between the
 * rows. Each service's texts are stacked, so a pick swaps them without
 * moving the rows (the old one leaves before the new one comes). The titles
 * are solid white faded as a whole, so their touching letters don't add up.
 * The mobile frame has no such rows: on phones they are an accordion (asked
 * on 2026-11-29), each title over its text with the list's sizes, a tap on
 * the title opening its text (one at a time).
 */
export function ServicesMethodSection({
  active,
  copy = false,
}: ServicesMethodSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();

  // The rules draw from the left as they come in.
  useGSAP(
    () => {
      if (copy) return;
      const media = gsap.matchMedia();
      media.add(MOTION, () => {
        gsap.utils
          .toArray<HTMLElement>("[data-rule]", sectionRef.current)
          .forEach((rule) => {
            gsap.from(rule, {
              scaleX: 0,
              transformOrigin: "0% 50%",
              duration: 1.2,
              ease: EASE.expo,
              scrollTrigger: { trigger: rule, start: "top 90%", once: true },
            });
          });
      });
      return () => media.revert();
    },
    { scope: sectionRef, dependencies: [copy] },
  );

  // A row opening or closing changes the page height: once it settles, the
  // triggers and the loop (its wrap point) measure the page again.
  const toggled = useRef(false);
  useEffect(() => {
    if (!toggled.current) return;
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), PANEL_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  const toggle = (stepIndex: number) => {
    toggled.current = true;
    setOpen((current) => (current === stepIndex ? null : stepIndex));
  };

  return (
    <section
      ref={sectionRef}
      data-header-theme="light"
      aria-label={SERVICES_PAGE.methodLabel}
      className="px-14 pt-36 pb-36 lg:px-0 lg:pt-84.75 lg:pb-73"
    >
      {METHOD_STEPS.map((step, stepIndex) => {
        const expanded = desktop || open === stepIndex;
        const panelId = `${id}-panel-${stepIndex}`;
        const title = (
          <SplitReveal
            as="span"
            split="lines"
            className={cn(
              "block text-white transition-opacity duration-300 ease-power3",
              expanded && !desktop ? "opacity-100" : "opacity-54",
            )}
          >
            {step.title}
          </SplitReveal>
        );
        return (
          <Fragment key={step.title}>
            {stepIndex > 0 && (
              <hr
                data-rule
                className={cn(
                  "my-22 h-px border-0 bg-iron lg:mr-119 lg:ml-99 lg:h-2",
                  step.ruleClassName,
                )}
              />
            )}
            <div className="lg:grid lg:grid-cols-[calc(var(--spacing)*1104)_calc(var(--spacing)*608)] lg:items-center lg:pl-86">
              <h2 className="text-service-sm lg:text-service">
                {desktop ? (
                  title
                ) : (
                  // Phones: the title opens its text; a plus turns into a
                  // minus while it is open.
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    tabIndex={copy ? -1 : undefined}
                    className="flex w-full items-center justify-between gap-16 text-left"
                    onClick={() => toggle(stepIndex)}
                  >
                    {title}
                    <span
                      aria-hidden
                      className="relative size-16 shrink-0 text-white"
                    >
                      <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-current" />
                      <span
                        className={cn(
                          "absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-current transition-[scale] duration-500 ease-power3 motion-reduce:transition-none",
                          expanded ? "scale-y-0" : "scale-y-100",
                        )}
                      />
                    </span>
                  </button>
                )}
              </h2>
              {/* Phones: the text slides open under its title (the row's
                  height eases from 0 to its own); desktop: always open. */}
              <div
                id={panelId}
                inert={!expanded}
                className={cn(
                  "grid transition-[grid-template-rows] duration-500 ease-power3 motion-reduce:transition-none lg:grid-rows-[1fr]",
                  expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <div className="min-h-0 overflow-hidden lg:overflow-visible">
                  <div
                    className={cn(
                      "grid w-304 pt-10 transition-opacity duration-500 ease-power3 lg:w-auto lg:pt-0",
                      expanded ? "opacity-100" : "opacity-0",
                    )}
                  >
                    {SERVICE_OFFER.map((service) => (
                      <div
                        key={service.id}
                        aria-hidden={service.id !== active}
                        className={cn(
                          "col-start-1 row-start-1 lg:self-center",
                          SERVICE_TEXT_SWAP.base,
                          service.id === active
                            ? SERVICE_TEXT_SWAP.shown
                            : SERVICE_TEXT_SWAP.hidden,
                        )}
                      >
                        <SplitReveal
                          split="lines"
                          className="text-service-copy-sm lg:text-service-copy"
                        >
                          {service.method[stepIndex]}
                        </SplitReveal>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Fragment>
        );
      })}
    </section>
  );
}

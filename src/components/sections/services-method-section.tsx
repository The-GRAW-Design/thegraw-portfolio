"use client";

import { Fragment, useRef } from "react";
import { SplitReveal } from "@/components/ui/split-reveal";
import {
  METHOD_STEPS,
  SERVICE_OFFER,
  SERVICE_TEXT_SWAP,
  SERVICES_PAGE,
} from "@/constants/services";
import { EASE, gsap, useGSAP } from "@/lib/gsap";
import type { ServiceId } from "@/types/project";
import { cn } from "@/utils/cn";

type ServicesMethodSectionProps = {
  /** The selected service: the rows show its texts. */
  active: ServiceId;
  /** The repeat of the page start at the end of the loop. */
  copy?: boolean;
};

const MOTION = "(prefers-reduced-motion: no-preference)";

/**
 * Figma "Services" 2.0 states, under the projects: "Como fazemos?",
 * "Metodologia" and "Idealização" at the left (x 86), the selected service's
 * text at x 1190 (24px, centred on its title), a #3C3C3C rule between the
 * rows. Each service's texts are stacked, so a pick swaps them without
 * moving the rows (the old one leaves before the new one comes). The titles
 * are solid white faded as a whole, so their touching letters don't add up.
 * The mobile frame has no such rows: phones stack each title over its text
 * with the list's sizes.
 */
export function ServicesMethodSection({
  active,
  copy = false,
}: ServicesMethodSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);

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

  return (
    <section
      ref={sectionRef}
      data-header-theme="light"
      aria-label={SERVICES_PAGE.methodLabel}
      className="px-14 pt-36 pb-36 lg:px-0 lg:pt-84.75 lg:pb-73"
    >
      {METHOD_STEPS.map((step, stepIndex) => (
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
            <SplitReveal
              as="h2"
              split="lines"
              className="text-service-sm text-white opacity-54 lg:text-service"
            >
              {step.title}
            </SplitReveal>
            <div className="mt-10 grid w-304 lg:mt-0 lg:w-auto">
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
        </Fragment>
      ))}
    </section>
  );
}

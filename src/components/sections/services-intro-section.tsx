"use client";

import { SplitReveal } from "@/components/ui/split-reveal";
import {
  SERVICE_OFFER,
  SERVICE_TEXT_SWAP,
  SERVICES_PAGE,
} from "@/constants/services";
import type { ServiceId } from "@/types/project";
import { cn } from "@/utils/cn";

type ServicesIntroSectionProps = {
  active: ServiceId;
  onSelect: (service: ServiceId) => void;
  /** The repeat of the page start at the end of the loop. */
  copy?: boolean;
};

/** Both faces of a service roll together, like the two sides of a drum. */
const ROLL =
  "col-start-1 row-start-1 transition-[translate] duration-700 ease-expo motion-reduce:transition-none";

/**
 * Figma "Services" 2.0 states (Frame 35027, 35073, 35074): the three
 * services in a fixed order, the selected one in Pirata One, and its text
 * at the left of the page, level with the last line of the list (as the
 * user showed on 2026-11-29; phones keep it under the list). Each line
 * holds both faces: picking a service rolls its line up into Pirata One while
 * the one picked before rolls back down; the third line stays still. Its text
 * comes in once the old one has gone. Desktop: the list ends where the
 * header "Menu" ends (as asked on 2026-11-19); phones follow the mobile
 * frame, at the left.
 */
export function ServicesIntroSection({
  active,
  onSelect,
  copy = false,
}: ServicesIntroSectionProps) {
  return (
    <section
      data-header-theme="light"
      className="pt-112 pb-59.5 lg:pt-189 lg:pb-65"
    >
      {!copy && <h1 className="sr-only">{SERVICES_PAGE.title}</h1>}
      {/* Desktop: the list on the right and the text on the left, level with
          its last line. The list ends where the header "Menu" ends; that
          word (`text-nav`, 2.38em) is centred in its 129 wide button, 37 from
          the edge, and the last letter of each service keeps 0.05em of side
          bearing inside its box. The text starts where the header "contato"
          (3.17em, 129 wide button 36 from the edge) starts. */}
      <div className="px-14 lg:flex lg:flex-row-reverse lg:items-end lg:justify-between lg:pr-[calc(var(--spacing)*37+(var(--spacing)*129-var(--text-nav)*2.38)/2-var(--text-title)*0.05)] lg:pl-[calc(var(--spacing)*36+(var(--spacing)*129-var(--text-nav)*3.17)/2)]">
        <ul
          aria-label={SERVICES_PAGE.title}
          className="flex flex-col items-start lg:w-950 lg:items-end"
        >
          {SERVICE_OFFER.map((service, index) => {
            const pressed = service.id === active;
            // Each word rises from under its line on load, one after the
            // other; picking a service never replays it.
            const reveal = {
              as: "span",
              split: "lines",
              trigger: "load",
              delay: 0.2 + index * 0.1,
              className: "block whitespace-nowrap",
            } as const;
            return (
              <li
                key={service.id}
                className="-mx-[0.2em] overflow-hidden px-[0.2em]"
              >
                <button
                  type="button"
                  aria-pressed={pressed}
                  tabIndex={copy ? -1 : undefined}
                  className={cn(
                    "group grid justify-items-start whitespace-nowrap lg:justify-items-end",
                    service.size,
                  )}
                  onClick={() => onSelect(service.id)}
                >
                  {/* Plain face: solid white faded as a whole, so letters
                      that touch (tight tracking) do not add up where they
                      overlap. The padding takes back the tracking the
                      browser adds after the last letter (desktop, right
                      aligned). */}
                  <span
                    className={cn(
                      ROLL,
                      pressed ? "-translate-y-[120%]" : "translate-y-0",
                    )}
                  >
                    <span className="block text-white opacity-54 transition-opacity duration-300 ease-power3 group-hover:opacity-80 lg:pr-[0.07em]">
                      <SplitReveal {...reveal}>{service.title}</SplitReveal>
                    </span>
                  </span>
                  {/* Selected face: Pirata One, from below. */}
                  <span
                    aria-hidden
                    className={cn(
                      ROLL,
                      "font-gothic tracking-normal text-white uppercase",
                      pressed ? "translate-y-0" : "translate-y-[120%]",
                    )}
                  >
                    <SplitReveal {...reveal}>{service.title}</SplitReveal>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Each service's text (Figma 24px in a 608 box; phones 12px at
            y 293 in a 106 tall box), stacked so the tallest sets the room.
            Desktop: centred on the last line of the list (a `text-title`
            line, 1.2 tall), whatever the length of the text. */}
        <div className="mt-22 grid min-h-106 lg:mt-0 lg:mb-[calc(var(--text-title)*0.6)] lg:min-h-0 lg:translate-y-1/2 lg:items-center">
          {SERVICE_OFFER.map((service) => {
            const shown = service.id === active;
            return (
              <div
                key={service.id}
                aria-hidden={!shown}
                className={cn(
                  "col-start-1 row-start-1 w-304 lg:w-608",
                  SERVICE_TEXT_SWAP.base,
                  shown ? SERVICE_TEXT_SWAP.shown : SERVICE_TEXT_SWAP.hidden,
                )}
              >
                <SplitReveal
                  split="lines"
                  trigger="load"
                  delay={0.45}
                  className="text-service-copy-sm lg:text-service-copy"
                >
                  {service.description}
                </SplitReveal>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

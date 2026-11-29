"use client";

import { useState } from "react";
import { SplitReveal } from "@/components/ui/split-reveal";
import { SERVICE_OFFER, SERVICES_PAGE } from "@/constants/services";
import type { ServiceId } from "@/types/project";
import { cn } from "@/utils/cn";

type ServicesIntroSectionProps = {
  active: ServiceId;
  onSelect: (service: ServiceId) => void;
  /** The repeat of the page start at the end of the loop. */
  copy?: boolean;
};

/**
 * Figma "Services" 2.0 states (Frame 35027, 35073, 35074): the three
 * services in a fixed order, the selected one in Pirata One, and its text
 * under the list, 65 below it, at the left of the list's 950 box. Picking
 * another one turns it to Pirata One in its place (its words rise again) and
 * fades its text in. Desktop: the list ends where the header "Menu" ends (as
 * asked on 2026-11-19); phones follow the mobile frame, at the left.
 */
export function ServicesIntroSection({
  active,
  onSelect,
  copy = false,
}: ServicesIntroSectionProps) {
  // After the first pick, a changed line rises at once (no load delay).
  const [picked, setPicked] = useState(false);

  const select = (service: ServiceId) => {
    if (service === active) return;
    setPicked(true);
    onSelect(service);
  };

  return (
    <section
      data-header-theme="light"
      className="pt-112 pb-59.5 lg:pt-189 lg:pb-65"
    >
      {!copy && <h1 className="sr-only">{SERVICES_PAGE.title}</h1>}
      {/* Desktop: the 950 box of the list ends where the header "Menu"
          ends; that word (`text-nav`) is centred in its 129 wide button, 37
          from the edge, and the last letter of each service keeps 0.05em of
          side bearing inside its box. */}
      <div className="px-14 lg:mr-[calc(var(--spacing)*37+(var(--spacing)*129-var(--text-nav)*2.38)/2-var(--text-title)*0.05)] lg:ml-auto lg:w-950 lg:px-0">
        <ul
          aria-label={SERVICES_PAGE.title}
          className="flex flex-col items-start lg:items-end"
        >
          {SERVICE_OFFER.map((service, index) => {
            const pressed = service.id === active;
            return (
              <li
                key={service.id}
                className="-mx-[0.2em] overflow-hidden px-[0.2em]"
              >
                {/* Right-aligned on desktop; the padding takes back the
                    tracking the browser adds after the last letter (Pirata
                    One has none). */}
                <button
                  type="button"
                  aria-pressed={pressed}
                  tabIndex={copy ? -1 : undefined}
                  className={cn(
                    "block whitespace-nowrap transition-colors duration-300 ease-power3",
                    service.size,
                    pressed
                      ? "font-gothic tracking-normal text-white uppercase"
                      : "text-white/54 hover:text-white/80 lg:pr-[0.07em]",
                  )}
                  onClick={() => select(service.id)}
                >
                  {/* Each word rises from under its line, one after the
                      other, and again whenever it changes face. */}
                  <SplitReveal
                    key={`${service.id}-${pressed}`}
                    as="span"
                    split="lines"
                    trigger="load"
                    delay={picked ? 0 : 0.2 + index * 0.1}
                    className="block whitespace-nowrap"
                  >
                    {service.title}
                  </SplitReveal>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Each service's text (Figma 24px in a 608 box; phones 12px at
            y 293 in a 106 tall box), stacked so the tallest sets the room;
            the selected one fades in. */}
        <div className="pointer-events-none mt-22 grid min-h-106 lg:mt-65 lg:min-h-0">
          {SERVICE_OFFER.map((service) => (
            <div
              key={service.id}
              aria-hidden={service.id !== active}
              className={cn(
                "col-start-1 row-start-1 w-304 transition-opacity duration-800 ease-power3 lg:w-608",
                service.id === active
                  ? "pointer-events-auto opacity-100"
                  : "opacity-0",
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
          ))}
        </div>
      </div>
    </section>
  );
}

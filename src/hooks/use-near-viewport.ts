"use client";

import { useEffect, useState, type RefObject } from "react";

type NearViewportOptions = {
  /** How near counts, as `IntersectionObserver.rootMargin` (% of the viewport). */
  margin?: string;
  /**
   * Watch the element's section (its closest `<section>`) instead, so content
   * parked out of view inside it (a panel waiting off to the side, clipped by
   * the section) counts as near with it.
   */
  section?: boolean;
  /** Off: near from the start. */
  enabled?: boolean;
};

/**
 * Whether the element has come within `margin` of the viewport. Turns true
 * once and stays so: heavy content (an effect, a text split into letters)
 * sets up as the scroll nears it instead of with the page.
 */
export function useNearViewport(
  ref: RefObject<HTMLElement | null>,
  {
    margin = "100% 100%",
    section = false,
    enabled = true,
  }: NearViewportOptions = {},
) {
  const [near, setNear] = useState(!enabled);

  useEffect(() => {
    const element = ref.current;
    if (!element || near) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: margin },
    );
    observer.observe((section && element.closest("section")) || element);
    return () => observer.disconnect();
  }, [ref, margin, section, near]);

  return near;
}

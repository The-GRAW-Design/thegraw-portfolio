"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { gsap, ScrollTrigger } from "@/lib/gsap";

let lenisInstance: Lenis | null = null;
const listeners = new Set<() => void>();

function setLenisInstance(next: Lenis | null) {
  lenisInstance = next;
  listeners.forEach((listener) => listener());
}

export function subscribeLenis(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLenis() {
  return lenisInstance;
}

/** Seconds the trip back to the top takes: longer from further down. */
const TOP_DURATION = { min: 0.9, max: 1.8, perScreen: 0.2 } as const;
const topEase = gsap.parseEase("power2.inOut");
/** A trip back to the top is under way (see `scrollToTop`). */
let jumping = false;
/** Counts the trips, so an old one's end never clears a newer one. */
let trips = 0;

/**
 * True while `scrollToTop` runs: the parts that hold the page on their
 * panels (`usePanelLock`) let it go by instead of catching it.
 */
export function isScrollJumping() {
  return jumping;
}

/**
 * Takes the page back to its top, smoothly (at once with reduced motion),
 * through any panel lock on the way. The user's scroll waits for it.
 */
export function scrollToTop() {
  const lenis = getLenis();
  if (!lenis) {
    window.scrollTo(0, 0);
    return;
  }
  const screens = lenis.animatedScroll / window.innerHeight;
  const duration = gsap.utils.clamp(
    TOP_DURATION.min,
    TOP_DURATION.max,
    TOP_DURATION.min + screens * TOP_DURATION.perScreen,
  );
  jumping = true;
  const trip = ++trips;
  const done = () => {
    if (trip === trips) jumping = false;
  };
  // A panel lock may have stopped the scroll: on again before the trip
  // (starting it later would cut the trip short).
  lenis.start();
  lenis.scrollTo(0, {
    duration,
    easing: topEase,
    lock: true,
    force: true,
    onComplete: done,
  });
  // In case the trip is cut short and never completes.
  gsap.delayedCall(duration + 0.5, done);
}

/**
 * Lets a page scroll without end, downward: Lenis wraps its scroll at the
 * page limit (`infinite`), and touch goes through Lenis too, since a native
 * swipe stops at the end of the page. Its scroll is not wrapped internally,
 * so the user's scrolls are kept from going above where the page started:
 * a scroll up on the first screen stays put, and after some turns the page
 * can be scrolled back up to its start, never past it. Returns the undo.
 */
export function loopLenis(lenis: Lenis) {
  const { infinite, syncTouch } = lenis.options;
  lenis.options.infinite = true;
  lenis.options.syncTouch = true;
  // On top of the speed cap (see `capScrollSpeed`).
  const capped = lenis.scrollTo;
  const scrollTo: Lenis["scrollTo"] = (target, options) =>
    capped.call(
      lenis,
      typeof target === "number" && options?.programmatic === false
        ? Math.max(0, target)
        : target,
      options,
    );
  lenis.scrollTo = scrollTo;
  lenis.resize();
  return () => {
    lenis.scrollTo = capped;
    lenis.options.infinite = infinite;
    lenis.options.syncTouch = syncTouch;
    lenis.resize();
  };
}

/** Share of the distance left that the scroll covers per 60fps frame. */
const LERP = 0.08;
/** Wheel and trackpad distance per notch, a little shorter. */
const WHEEL_MULTIPLIER = 0.85;
/**
 * How far the user's scroll may run ahead of the page, in screen heights:
 * it caps the scroll speed (about 2.4 screens a second on the wheel), so a
 * hard spin or flick can't race the page past its pinned and animated
 * parts. A swipe glides further than a wheel notch.
 */
const MAX_LEAD = { wheel: 0.5, touch: 1 } as const;

/**
 * Keeps each wheel, trackpad or swipe target within `MAX_LEAD` of where the
 * page is. Only the user's scrolls: anchors and code scroll as asked.
 * Returns the undo.
 */
function capScrollSpeed(lenis: Lenis) {
  // Seen before Lenis (capture): what the next target comes from.
  let input: keyof typeof MAX_LEAD = "wheel";
  const onWheel = () => {
    input = "wheel";
  };
  const onTouch = () => {
    input = "touch";
  };
  const listen = { capture: true, passive: true } as const;
  window.addEventListener("wheel", onWheel, listen);
  window.addEventListener("touchstart", onTouch, listen);

  const scrollTo: Lenis["scrollTo"] = (target, options) => {
    if (typeof target === "number" && options?.programmatic === false) {
      const lead = window.innerHeight * MAX_LEAD[input];
      const from = lenis.animatedScroll;
      target = Math.min(from + lead, Math.max(from - lead, target));
    }
    return Lenis.prototype.scrollTo.call(lenis, target, options);
  };
  lenis.scrollTo = scrollTo;
  return () => {
    window.removeEventListener("wheel", onWheel, listen);
    window.removeEventListener("touchstart", onTouch, listen);
  };
}

type SmoothScrollProviderProps = {
  children: ReactNode;
};

export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  const reducedMotion = useReducedMotion();
  const pathname = usePathname();

  useEffect(() => {
    if (reducedMotion) return;

    // Touch goes through Lenis as well: the scroll and everything drawn
    // from it (the home sword, pins, parallax) move in the same frame,
    // instead of the native scroll running ahead of them on phones.
    const lenis = new Lenis({
      autoRaf: false,
      lerp: LERP,
      wheelMultiplier: WHEEL_MULTIPLIER,
      syncTouch: true,
      anchors: true,
    });
    const uncap = capScrollSpeed(lenis);
    const onTick = (time: number) => lenis.raf(time * 1000);

    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);
    setLenisInstance(lenis);

    return () => {
      gsap.ticker.remove(onTick);
      uncap();
      lenis.destroy();
      setLenisInstance(null);
    };
  }, [reducedMotion]);

  useEffect(() => {
    getLenis()?.scrollTo(0, { immediate: true, force: true });
    ScrollTrigger.refresh();
  }, [pathname]);

  // Web fonts change text metrics: recompute trigger positions once loaded.
  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (active) ScrollTrigger.refresh();
    });
    return () => {
      active = false;
    };
  }, []);

  return children;
}

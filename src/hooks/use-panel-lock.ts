"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useStepInput } from "@/hooks/use-step-input";
import { EASE, gsap, ScrollTrigger } from "@/lib/gsap";
import { getLenis, isScrollJumping } from "@/lib/smooth-scroll-provider";

/** Leaving the panels, the page goes on by this share of the screen… */
const CARRY = 0.5;
/** …in this long (s). */
const CARRY_DURATION = 0.9;
/** Scroll (px) away from the lock that means the page moved some other way. */
const DRIFT = 4;
/** A pause (ms) between wheel events that starts a new gesture. */
const QUIET_GAP = 180;
/** Right after locking, a moving page (a touch fling) is put back (ms). */
const SETTLE = 450;

type Step = 1 | -1;

/** What the panels do when the lock steps through them. */
export type PanelMoves = {
  /** Goes from panel `from` to `to`; calls `done` once it has settled. */
  move: (to: number, from: number, done: () => void) => void;
  /** The page has just locked on the panels, showing panel `index`. */
  onLock?: (index: number) => void;
};

type PanelLockOptions = {
  /** How many panels there are. */
  count: number;
  /** Media query the lock runs under (it lets the page scroll otherwise). */
  query: string;
  /**
   * Run when the lock starts (inside a GSAP context, undone with it): sets
   * the panels up and returns how they move.
   */
  setup: (root: HTMLElement) => PanelMoves | null;
};

/**
 * Locks the page on a full-screen set of panels (`rootRef`) when its top
 * reaches the top of the screen, from either side: each scroll gesture,
 * swipe or arrow key then moves one panel (the rest of the gesture, or a
 * trackpad's glide, is ignored until a new one starts), and past the first
 * or the last panel the page lets go and scrolls on. Any other way of
 * scrolling away (the scrollbar, keys) lets it go too, and a trip back to
 * the top (`scrollToTop`) goes by without locking. Shared by the studio's
 * purpose/pillars/foundations and the home cases on desktop.
 */
export function usePanelLock(
  rootRef: RefObject<HTMLElement | null>,
  { count, query, setup }: PanelLockOptions,
) {
  const inputRef = useRef<{ active: boolean; step: (step: Step) => void }>({
    active: false,
    step: () => {},
  });
  const setupRef = useRef(setup);
  useEffect(() => {
    setupRef.current = setup;
  });

  useStepInput(
    rootRef,
    (step) => inputRef.current.step(step),
    () => inputRef.current.active,
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root || count < 1) return;
    const input = inputRef.current;
    const carryEase = gsap.parseEase(EASE.out);
    const media = gsap.matchMedia();

    media.add(query, () => {
      const moves = setupRef.current(root);
      if (!moves) return;

      let index = 0;
      let busy = false;
      let state: "before" | "locked" | "after" = "before";
      // One gesture moves one panel: the rest of it (or a trackpad's
      // glide) is ignored until a new one starts (a pause in the wheel, a
      // new touch, a key).
      let armed = false;
      let lastInput = 0;
      const onInput = (event: Event) => {
        const now = performance.now();
        if (event.type !== "wheel" || now - lastInput > QUIET_GAP) {
          armed = true;
        }
        lastInput = now;
      };

      /** Puts the page at the lock. */
      const hold = (at: number) => {
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(at, { immediate: true, force: true });
        else window.scrollTo(0, at);
      };
      let settleUntil = 0;

      // The page's scroll where the panels fill the screen.
      const place = ScrollTrigger.create({
        trigger: root,
        start: "top top",
        onRefresh: (self) => {
          if (state === "locked") hold(self.start);
        },
      });
      state = window.scrollY > place.start + DRIFT ? "after" : "before";

      const lock = () => {
        state = "locked";
        // The page's smooth scroll leaves the panels' input alone, and the
        // page stays still (that also ends a touch fling on the way in).
        root.setAttribute("data-lenis-prevent", "");
        getLenis()?.stop();
        settleUntil = performance.now() + SETTLE;
        hold(place.start);
        input.active = true;
        armed = false;
        lastInput = performance.now();
        moves.onLock?.(index);
      };

      const release = (direction: Step, carry: boolean) => {
        state = direction > 0 ? "after" : "before";
        input.active = false;
        root.removeAttribute("data-lenis-prevent");
        getLenis()?.start();
        if (!carry) return;
        const to = Math.round(
          place.start + direction * window.innerHeight * CARRY,
        );
        const lenis = getLenis();
        // Locked, so the rest of the swipe doesn't cut it short; timed, so
        // it always ends and unlocks (a lerp glide toward a fractional
        // target never settles, and the page would stay locked).
        if (lenis) {
          lenis.scrollTo(to, {
            lock: true,
            duration: CARRY_DURATION,
            easing: carryEase,
          });
        } else window.scrollTo({ top: to, behavior: "smooth" });
      };

      input.step = (step) => {
        if (state !== "locked" || busy || !armed) return;
        armed = false;
        const next = index + step;
        if (next < 0 || next >= count) {
          release(step, true);
          return;
        }
        const from = index;
        index = next;
        busy = true;
        moves.move(next, from, () => {
          busy = false;
        });
      };

      // Locks when the scroll reaches the panels from either side.
      let last = window.scrollY;
      const onScroll = () => {
        const y = window.scrollY;
        const at = place.start;
        if (isScrollJumping()) {
          if (state === "locked") release(y > at ? 1 : -1, false);
          else state = y > at + DRIFT ? "after" : "before";
        } else if (state === "locked") {
          if (Math.abs(y - at) <= DRIFT) {
            // In place.
          } else if (performance.now() < settleUntil) hold(at);
          else release(y > at ? 1 : -1, false);
        } else if (state === "before" && last < at && y >= at) {
          lock();
        } else if (state === "after" && last > at && y <= at) {
          lock();
        }
        last = y;
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      // Seen before the panels' input (capture), to arm it for this event.
      const inputs = ["wheel", "touchstart", "keydown"] as const;
      inputs.forEach((type) =>
        window.addEventListener(type, onInput, {
          capture: true,
          passive: true,
        }),
      );

      return () => {
        window.removeEventListener("scroll", onScroll);
        inputs.forEach((type) =>
          window.removeEventListener(type, onInput, { capture: true }),
        );
        root.removeAttribute("data-lenis-prevent");
        if (state === "locked") getLenis()?.start();
        input.active = false;
        input.step = () => {};
      };
    });
    return () => media.revert();
  }, [rootRef, count, query]);
}

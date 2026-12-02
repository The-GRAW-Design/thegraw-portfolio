"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/utils/cn";

/** What can be clicked: the dot turns RED GRAW over it. */
const INTERACTIVE = "a, button, summary, label, [role='button']";

/**
 * What the dot shows of the page behind it, pixel by pixel: softened a
 * little (so a dithered picture reads as its tone, not its grain), turned
 * to its opposite in gray, then pushed to black or white (light behind
 * gives black, dark or red behind gives white), and finally mapped onto
 * BLACK GRAW (#0f0f0f, 0.059) and WHITE GRAW (#ebebeb, 0.922):
 * brightness 0.978 then contrast 0.882 take 0 → 0.059 and 1 → 0.922.
 */
const SEE_THROUGH =
  "[backdrop-filter:blur(2px)_invert(1)_grayscale(1)_contrast(100)_brightness(0.978)_contrast(0.882)] [-webkit-backdrop-filter:blur(2px)_invert(1)_grayscale(1)_contrast(100)_brightness(0.978)_contrast(0.882)]";

/**
 * The cursor, a dot like readymag.com/custom-cursor's (asked on
 * 2026-12-02). It follows the mouse as it is and takes, pixel by pixel, the
 * tone that reads best over what is behind it: WHITE GRAW over black and
 * red, BLACK GRAW over light fills and over white letters, split exactly
 * where it sits half on one and half on the other. Over anything that can
 * be clicked it turns RED GRAW. Mouse and pen only: touch screens keep
 * their own, and the system cursor stays hidden while the dot is on.
 */
export function DotCursor() {
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    const media = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!dot) return;

    let x = 0;
    let y = 0;
    let frame = 0;
    let shown = false;
    let active = false;

    // Clickable or not, from what is under the dot: also after a scroll,
    // when the page has moved under a still mouse.
    const look = () => {
      frame = 0;
      if (!shown) return;
      const top = document.elementFromPoint(x, y);
      const next = top?.closest(INTERACTIVE) != null;
      if (next === active) return;
      active = next;
      dot.toggleAttribute("data-active", active);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(look);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      // Where the mouse is, right away (no easing: it is the cursor).
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!shown) {
        shown = true;
        dot.setAttribute("data-shown", "");
      }
      schedule();
    };
    const onLeave = () => {
      shown = false;
      dot.removeAttribute("data-shown");
    };

    const start = () => {
      document.documentElement.setAttribute("data-dot-cursor", "");
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("scroll", schedule, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    };
    const stop = () => {
      document.documentElement.removeAttribute("data-dot-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", schedule);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
      frame = 0;
      onLeave();
    };
    const onChange = () => {
      stop();
      if (media.matches) start();
    };

    if (media.matches) start();
    media.addEventListener("change", onChange);
    return () => {
      media.removeEventListener("change", onChange);
      stop();
    };
  }, []);

  return (
    // The box only moves; the dot inside it is centred on the mouse.
    <div
      ref={dotRef}
      aria-hidden
      className="group pointer-events-none fixed top-0 left-0 z-90 opacity-0 will-change-transform data-shown:opacity-100"
    >
      <div
        className={cn(
          "relative -mt-[12px] -ml-[12px] size-[24px] overflow-hidden rounded-full",
          SEE_THROUGH,
        )}
      >
        <span className="absolute inset-0 rounded-full bg-red-graw opacity-0 transition-opacity duration-200 ease-power3 group-data-active:opacity-100 motion-reduce:transition-none" />
      </div>
    </div>
  );
}

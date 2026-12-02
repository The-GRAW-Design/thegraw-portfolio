"use client";

import { useEffect, useRef } from "react";

/** What can be clicked: the dot turns RED GRAW over it. */
const INTERACTIVE = "a, button, summary, label, [role='button']";

/**
 * The cursor, a dot like readymag.com/custom-cursor's (asked on
 * 2026-12-02). It follows the mouse as it is and stays white everywhere,
 * ringed in BLACK GRAW so it shows on light parts too (the user chose that
 * over a dot changing its tone with the page behind it); over anything that
 * can be clicked, and while the button is down, it turns RED GRAW. Mouse and pen only: touch screens keep their own, and the
 * system cursor stays hidden while the dot is on.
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
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") dot.setAttribute("data-pressed", "");
    };
    const onUp = () => dot.removeAttribute("data-pressed");

    const start = () => {
      document.documentElement.setAttribute("data-dot-cursor", "");
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      window.addEventListener("pointercancel", onUp, { passive: true });
      window.addEventListener("scroll", schedule, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    };
    const stop = () => {
      document.documentElement.removeAttribute("data-dot-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("scroll", schedule);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
      frame = 0;
      onLeave();
      onUp();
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
      <div className="relative -mt-[12px] -ml-[12px] size-[24px] rounded-full border-[1.5px] border-black-graw bg-white">
        <span className="absolute inset-0 rounded-full bg-red-graw opacity-0 transition-opacity duration-200 ease-power3 group-data-active:opacity-100 group-data-pressed:opacity-100 motion-reduce:transition-none" />
      </div>
    </div>
  );
}

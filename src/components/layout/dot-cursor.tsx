"use client";

import { useEffect, useRef } from "react";

/** The page's links and buttons: the dot grows over them. */
const INTERACTIVE = "a, button, summary, label, [role='button']";
/** Pictures: their colors can't be read, so their section's tone counts. */
const MEDIA = new Set(["IMG", "CANVAS", "VIDEO", "PICTURE", "svg"]);
/** Above this luminance a color is light, and the dot goes dark on it. */
const LIGHT = 0.4;
/** How often (ms) the dot looks again while the mouse rests. */
const RECHECK = 250;

type Tone = "light" | "dark";

/** Relative luminance and alpha of a computed CSS color, if it is sRGB. */
function readColor(value: string) {
  let channels: number[] | null = null;
  let alpha = 1;
  const rgb = value.match(/^rgba?\(([^)]+)\)$/);
  const srgb = value.match(/^color\(srgb ([^)]+)\)$/);
  if (rgb) {
    const parts = rgb[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    channels = parts.slice(0, 3).map((part) => part / 255);
    alpha = parts[3] ?? 1;
  } else if (srgb) {
    const parts = srgb[1]
      .split(/[\s/]+/)
      .filter(Boolean)
      .map(Number);
    channels = parts.slice(0, 3);
    alpha = parts[3] ?? 1;
  }
  if (!channels || channels.some(Number.isNaN)) return null;
  const [r, g, b] = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return { luminance: 0.2126 * r + 0.7152 * g + 0.0722 * b, alpha };
}

/** The dot's tone over a color: dark on light, light on dark. */
const against = (luminance: number): Tone =>
  luminance > LIGHT ? "dark" : "light";
const invert = (tone: Tone): Tone => (tone === "light" ? "dark" : "light");

/** A section's tone, from the header theme it asks for over it. */
const sectionTone = (section: HTMLElement): Tone =>
  section.dataset.headerTheme === "dark" ? "dark" : "light";

/** Whether (x, y) falls on the text of `element` itself. */
function onText(element: Element, x: number, y: number) {
  const range = document.createRange();
  for (const node of element.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (
        x >= rect.left &&
        x <= rect.right &&
        y >= rect.top &&
        y <= rect.bottom
      )
        return true;
    }
  }
  return false;
}

/**
 * The dot's tone over what fills (x, y), skipping `skip` (the header): the
 * first solid background down the layers there, or, over a picture, the
 * tone of its section (`data-header-theme`).
 */
function fillTone(layers: Element[], skip?: Element | null): Tone {
  for (const layer of layers) {
    if (layer === document.body || layer === document.documentElement) break;
    if (skip?.contains(layer) || !(layer instanceof Element)) continue;
    if (MEDIA.has(layer.tagName)) {
      const section = layer.closest<HTMLElement>("[data-header-theme]");
      if (section) return sectionTone(section);
      continue;
    }
    const fill = readColor(getComputedStyle(layer).backgroundColor);
    if (fill && fill.alpha >= 0.5) return against(fill.luminance);
    if (layer instanceof HTMLElement && layer.dataset.headerTheme)
      return sectionTone(layer);
  }
  const page = readColor(getComputedStyle(document.body).backgroundColor);
  return page ? against(page.luminance) : "dark";
}

/** The dot's tone at (x, y), and whether it is over a link or a button. */
function lookAt(x: number, y: number) {
  const layers = document.elementsFromPoint(x, y);
  const top = layers[0];
  if (!top) return { tone: "dark" as Tone, active: false };
  const active = top.closest(INTERACTIVE) !== null;

  // Header items wear the opposite tone of the section under them.
  const header = top.closest("header");
  if (header && top.closest("[data-header-item]"))
    return { tone: invert(fillTone(layers, header)), active };

  // Over text: the opposite of the text's color (letters cut out of a
  // layer show the dark page behind them).
  if (onText(top, x, y)) {
    const ink = readColor(getComputedStyle(top).color);
    if (ink && ink.alpha >= 0.3)
      return { tone: against(ink.luminance), active };
    if (top.closest("[data-knockout-text]"))
      return { tone: "light" as Tone, active };
  }
  return { tone: fillTone(layers), active };
}

/**
 * The cursor, a dot (readymag.com/custom-cursor, asked on 2026-12-02): it
 * follows the mouse as it is, and takes the tone that reads best over what
 * is under it: WHITE GRAW over black and red, BLACK GRAW over light fills,
 * and the opposite of a text it passes over (black over white letters). It
 * grows over links and buttons. Mouse and pen only; touch screens keep
 * theirs, and the system cursor stays hidden while the dot is there.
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
    let tone: Tone | null = null;
    let active = false;

    const paint = () => {
      frame = 0;
      if (!shown) return;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      const look = lookAt(x, y);
      if (look.tone !== tone) {
        tone = look.tone;
        dot.dataset.tone = tone;
      }
      if (look.active !== active) {
        active = look.active;
        dot.toggleAttribute("data-active", active);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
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
    const onDown = () => dot.setAttribute("data-pressed", "");
    const onUp = () => dot.removeAttribute("data-pressed");

    let interval = 0;
    const start = () => {
      document.documentElement.setAttribute("data-dot-cursor", "");
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      // The page moves under a still mouse: scrolls, slides, menus.
      window.addEventListener("scroll", schedule, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      interval = window.setInterval(schedule, RECHECK);
    };
    const stop = () => {
      document.documentElement.removeAttribute("data-dot-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("scroll", schedule);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.clearInterval(interval);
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
    <div
      ref={dotRef}
      aria-hidden
      data-tone="dark"
      className="pointer-events-none fixed top-0 left-0 z-90 -mt-[12px] -ml-[12px] size-[24px] rounded-full opacity-0 transition-[background-color,scale,opacity] duration-200 ease-power3 will-change-transform data-active:scale-150 data-pressed:scale-75 data-shown:opacity-100 data-[tone=dark]:bg-black-graw data-[tone=light]:bg-white-graw motion-reduce:transition-none"
    />
  );
}

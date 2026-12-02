"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/utils/cn";

type TiltedCardProps = {
  /** The card face; it fills the card. */
  children: ReactNode;
  /** Label that follows the cursor over the card (mouse only). */
  caption?: string;
  /** Size of the card while the cursor is over it. */
  scaleOnHover?: number;
  /** Largest tilt, in degrees, with the cursor at an edge. */
  rotateAmplitude?: number;
  /** Perspective of the tilt: px, or any CSS length (e.g. in design px). */
  perspective?: number | string;
  /** 0 snappy … 1 floaty: the spring the tilt follows. */
  smoothness?: number;
  /** How far the face shifts against the tilt, per unit of `depth`. */
  parallax?: number;
  /** Depth of the face (negative: it sits behind the card's frame). */
  depth?: number;
  /** Strength of the shadow under the lifted card (0–1). */
  shadow?: number;
  /**
   * A plate behind the card, the card's size (e.g. its color): hidden at
   * rest, it shows past the edge that sinks as the card tilts.
   */
  plateClassName?: string;
  className?: string;
};

/**
 * How far the plate slides toward the sinking edge at full tilt, in design
 * px: the card's own tilt barely uncovers it, the card being lifted.
 */
const PLATE_REACH = 40;

type Springs = Record<string, number>;

/** Each layer shifts with the tilt by its depth (design px: 2K/4K scale it). */
const LAYER_TRANSFORM =
  "translate3d(calc(var(--tc-px, 0) * var(--tc-depth, 0) * var(--spacing)), calc(var(--tc-py, 0) * var(--tc-depth, 0) * var(--spacing)), 0)";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** One spring (key, its velocity `v<key>`) stepped toward its target. */
const step = (
  state: Springs,
  key: string,
  target: number,
  omega: number,
  zeta: number,
  dt: number,
) => {
  const velocity = `v${key}`;
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (let index = 0; index < steps; index++) {
    state[velocity] +=
      (omega * omega * (target - state[key]) -
        2 * zeta * omega * state[velocity]) *
      h;
    state[key] += state[velocity] * h;
  }
  const settled =
    Math.abs(target - state[key]) < 0.001 && Math.abs(state[velocity]) < 0.01;
  if (settled) {
    state[key] = target;
    state[velocity] = 0;
  }
  return !settled;
};

/**
 * React Bits TiltedCard, adapted: the card tilts in 3D toward the cursor on
 * springs, grows a little and lifts off a soft shadow, its face shifting
 * against the tilt for depth, while a label rides along with the cursor and
 * leans with its speed. Kept from the original: the spring model and its
 * values. Left out: the glare and rim light, the flip to a back face, the
 * gyroscope, the entrance and the press (the card sits inside a link, which
 * keeps the click and the keyboard; its focus lifts the card too). Touch
 * screens see the card still. With reduced motion it neither tilts nor grows.
 */
export function TiltedCard({
  children,
  caption,
  scaleOnHover = 1.05,
  rotateAmplitude = 12,
  perspective = 800,
  smoothness = 0.6,
  parallax = 1,
  depth = -24,
  shadow = 0.5,
  plateClassName,
  className,
}: TiltedCardProps) {
  const figureRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLElement>(null);
  const settings = {
    amplitude: clamp(rotateAmplitude, 0, 60),
    scale: Math.max(0.5, scaleOnHover),
    smoothness: clamp(smoothness, 0, 1),
    parallax: Math.max(0, parallax),
    shadow: clamp(shadow, 0, 1),
  };
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  });

  useEffect(() => {
    const figure = figureRef.current;
    const body = bodyRef.current;
    if (!figure || !body) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const state: Springs = {
      rx: 0,
      vrx: 0,
      ry: 0,
      vry: 0,
      lift: 0,
      vlift: 0,
      shown: 0,
      vshown: 0,
      tip: 0,
      vtip: 0,
      tx: 0,
      ty: 0,
    };
    const pointer = { nx: 0, ny: 0, x: 0, y: 0, vx: 0, last: 0, inside: false };
    const host = figure.closest<HTMLElement>("a, button") ?? figure;
    let focused = false;
    let visible = true;
    let raf = 0;
    let last = 0;

    const frame = (now: number) => {
      raf = 0;
      const s = settingsRef.current;
      const dt = clamp((now - last) / 1000 || 0, 0, 0.05);
      last = Math.max(last, now);
      let busy = false;

      const amplitude = reduced ? 0 : s.amplitude;
      const inputX = pointer.inside ? pointer.nx : 0;
      const inputY = pointer.inside ? pointer.ny : 0;
      const omega = 20 * Math.pow(0.2, s.smoothness);
      const zeta = 1 - 0.3 * s.smoothness;
      const lifted = (pointer.inside || focused) && !reduced ? 1 : 0;

      busy = step(state, "rx", -inputY * amplitude, omega, zeta, dt) || busy;
      busy = step(state, "ry", inputX * amplitude, omega, zeta, dt) || busy;
      busy =
        step(state, "lift", lifted, omega, Math.max(zeta, 0.85), dt) || busy;

      const active = lifted > 0 || state.lift > 0.01;
      if (active !== figure.hasAttribute("data-active"))
        figure.toggleAttribute("data-active", active);
      const scale = 1 + (s.scale - 1) * state.lift;
      const radiansX = (state.rx * Math.PI) / 180;
      const radiansY = (state.ry * Math.PI) / 180;
      body.style.transform = `rotateX(${state.rx.toFixed(3)}deg) rotateY(${state.ry.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
      body.style.setProperty(
        "--tc-px",
        (Math.sin(radiansY) * s.parallax).toFixed(4),
      );
      body.style.setProperty(
        "--tc-py",
        (-Math.sin(radiansX) * s.parallax).toFixed(4),
      );

      const shade = shadowRef.current;
      if (shade) {
        const offsetX = -Math.sin(radiansY) * 22;
        const offsetY = 12 + 16 * state.lift + Math.sin(radiansX) * 18;
        const spread = scale * (0.86 + 0.04 * state.lift);
        // In design px, so the shadow keeps its reach on 2K and 4K.
        shade.style.transform = `translate3d(calc(${offsetX.toFixed(2)} * var(--spacing)), calc(${offsetY.toFixed(2)} * var(--spacing)), 0) scale(${spread.toFixed(4)})`;
        shade.style.opacity = (s.shadow * (0.6 + 0.4 * state.lift)).toFixed(3);
      }

      // The plate slides toward the edge the cursor presses down (that edge
      // sinks), so it shows past it; centred, the card covers it.
      const plate = plateRef.current;
      if (plate) {
        const reach = amplitude > 0 ? PLATE_REACH / amplitude : 0;
        const x = state.ry * reach;
        const y = -state.rx * reach;
        plate.style.transform = `translate3d(calc(${x.toFixed(2)} * var(--spacing)), calc(${y.toFixed(2)} * var(--spacing)), 0)`;
      }

      const label = captionRef.current;
      if (label) {
        busy = step(state, "shown", pointer.inside ? 1 : 0, 16, 1, dt) || busy;
        const follow = 1 - Math.exp(-dt / 0.035);
        state.tx += (pointer.x - state.tx) * follow;
        state.ty += (pointer.y - state.ty) * follow;
        if (
          Math.abs(pointer.x - state.tx) + Math.abs(pointer.y - state.ty) >
          0.2
        )
          busy = true;
        pointer.vx *= Math.exp(-dt / 0.08);
        busy =
          step(
            state,
            "tip",
            reduced ? 0 : clamp(-pointer.vx * 0.012, -14, 14),
            18,
            0.62,
            dt,
          ) || busy;
        label.style.transform = `translate3d(${state.tx.toFixed(1)}px, ${state.ty.toFixed(1)}px, 0) rotate(${state.tip.toFixed(2)}deg)`;
        label.style.opacity = Math.max(0, state.shown).toFixed(3);
      }

      if (busy && visible) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const isMouse = (event: PointerEvent) =>
      event.pointerType === "mouse" || event.pointerType === "pen";
    const track = (event: PointerEvent) => {
      const rect = figure.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const now = performance.now();
      const elapsed = Math.max(8, now - (pointer.last || now - 16)) / 1000;
      pointer.vx += ((x - pointer.x) / elapsed - pointer.vx) * 0.5;
      pointer.last = now;
      pointer.x = x;
      pointer.y = y;
      pointer.nx = clamp((x - width / 2) / (width / 2), -1, 1);
      pointer.ny = clamp((y - height / 2) / (height / 2), -1, 1);
    };
    const enter = (event: PointerEvent) => {
      pointer.inside = true;
      pointer.vx = 0;
      pointer.last = 0;
      track(event);
      // The label starts where the cursor came in, not from a corner.
      state.tx = pointer.x;
      state.ty = pointer.y;
    };

    const onEnter = (event: PointerEvent) => {
      if (!isMouse(event)) return;
      enter(event);
      wake();
    };
    const onMove = (event: PointerEvent) => {
      if (!isMouse(event)) return;
      if (!pointer.inside) enter(event);
      else track(event);
      wake();
    };
    const onLeave = () => {
      pointer.inside = false;
      pointer.vx = 0;
      wake();
    };
    // A leave the card never heard (a fast move onto something on top).
    const onWindowMove = (event: PointerEvent) => {
      if (pointer.inside && !figure.contains(event.target as Node)) onLeave();
    };
    const onFocus = () => {
      focused = host.matches(":focus-visible");
      wake();
    };
    const onBlur = () => {
      focused = false;
      wake();
    };

    figure.addEventListener("pointerenter", onEnter);
    figure.addEventListener("pointermove", onMove);
    figure.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointermove", onWindowMove, { passive: true });
    host.addEventListener("focus", onFocus);
    host.addEventListener("blur", onBlur);

    // Asleep off screen.
    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      wake();
    });
    observer.observe(figure);
    wake();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      figure.removeEventListener("pointerenter", onEnter);
      figure.removeEventListener("pointermove", onMove);
      figure.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointermove", onWindowMove);
      host.removeEventListener("focus", onFocus);
      host.removeEventListener("blur", onBlur);
    };
  }, []);

  return (
    <figure
      ref={figureRef}
      className={cn(
        "relative m-0 size-full select-none data-active:z-2",
        className,
      )}
      style={{
        perspective:
          typeof perspective === "number" ? `${perspective}px` : perspective,
      }}
    >
      <div
        ref={shadowRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-black opacity-0 blur-[calc(var(--spacing)*20)] will-change-[transform,opacity]"
      />
      {plateClassName && (
        <div
          ref={plateRef}
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 will-change-transform",
            plateClassName,
          )}
        />
      )}
      <div
        ref={bodyRef}
        className="relative size-full will-change-transform transform-3d"
      >
        <div className="absolute inset-0 isolate overflow-hidden">
          <div
            className="absolute inset-0"
            style={
              {
                "--tc-depth": depth,
                transform: LAYER_TRANSFORM,
              } as CSSProperties
            }
          >
            {children}
          </div>
        </div>
      </div>
      {caption && (
        <figcaption
          ref={captionRef}
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 z-3 mt-16 ml-14 origin-top-left bg-red-graw p-8 font-gothic text-project-caption whitespace-nowrap text-white opacity-0 will-change-[transform,opacity]"
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

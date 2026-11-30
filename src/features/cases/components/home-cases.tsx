"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Counter } from "@/components/ui/react-bits/counter";
import { CASE_COLLAGE, CASE_COLLAGE_MOBILE } from "@/constants/cases";
import { HOME_PAGE } from "@/constants/pages";
import { findProject, getProjectHref } from "@/constants/projects";
import {
  CollageImage,
  collageBoxStyle,
  COLLAGE_SIZE,
  COLLAGE_SIZE_MOBILE,
} from "@/features/cases/components/collage-image";
import { SwapText } from "@/features/cases/components/swap-text";
import {
  REST_OPACITY,
  usePieceVisibility,
} from "@/features/cases/hooks/use-piece-visibility";
import {
  createPieceMotion,
  MAIN_PARALLAX,
  PIECE_PARALLAX,
} from "@/features/cases/utils/collage-motion";
import { openCaseTransition } from "@/features/cases/utils/open-case-transition";
import { useDeviceTilt } from "@/hooks/use-device-tilt";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { getLenis } from "@/lib/smooth-scroll-provider";
import type { Project, ProjectCollage } from "@/types/project";
import { cn } from "@/utils/cn";
import { DESKTOP_QUERY } from "@/constants/breakpoints";

type CaseWithCollage = Project & { collage: ProjectCollage };

const CASES = HOME_PAGE.cases
  .map((slug) => findProject(slug))
  .filter((project): project is CaseWithCollage => Boolean(project?.collage));

/** Scroll per case, in viewport heights, while the section is pinned. */
const SCROLL_PER_CASE = 0.85;
/** Share of the eased distance covered per 60fps frame. */
const FOLLOW = 0.16;
/** Distance between stacked cases, in stage heights (desktop). */
const STACK_GAP = 0.92;
/** Phones: distance between cases side by side, in stage widths. */
const SIDE_GAP = 1;
/** Phones: shortest sideways swipe (px) that steps to another case. */
const SWIPE_MIN = 40;
/** Seconds the page takes to scroll to the case a swipe asks for. */
const SWIPE_DURATION = 0.9;
/** How much a case shrinks while it is away from the center. */
const AWAY_SCALE = 0.06;
/**
 * Parallax of the case and of the pieces (× each piece depth), in design px:
 * the cases page's on desktop (cursor), a shorter one with the phone tilt.
 */
const PARALLAX = {
  desktop: { main: MAIN_PARALLAX, pieces: PIECE_PARALLAX },
  phone: { main: 12, pieces: 48 },
} as const;

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Figma home "Cases" (1920×1080; phones "iPhone 16 - 2"): the collages of
 * the cases page, one at a time, stepped through by the scroll while the
 * section stays pinned. The pieces float and follow the cursor, each at its
 * depth, and the hovered one pops; none of them backs away from the cursor
 * (as they do on the cases page). On phones they follow the tilt (left tilts
 * move them left). Phones use the portrait collage and keep the "Ver todos"
 * band at the bottom of the same screen, and their cases come in sideways:
 * the scroll slides them across, and a sideways swipe steps to the next or
 * previous one (it scrolls the page to that case).
 */
type HomeCasesProps = {
  /** Phones: the "Ver todos" band, kept at the bottom of the pinned screen. */
  band?: ReactNode;
};

export function HomeCases({ band }: HomeCasesProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pieceRefs = useRef<(HTMLElement | null)[][]>([]);
  /** Per case, the inner box of each piece (the one that fades and pops). */
  const innerRefs = useRef<(HTMLElement | null)[][]>([]);
  const boxRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const reducedMotion = useReducedMotion();
  const tilt = useDeviceTilt(!desktop && !reducedMotion);
  const router = useRouter();
  const count = CASES.length;
  const collage = desktop ? CASE_COLLAGE : CASE_COLLAGE_MOBILE;
  const collageSize = desktop ? COLLAGE_SIZE : COLLAGE_SIZE_MOBILE;
  const current = CASES[active];

  const { onPieceEnter, onPieceLeave } = usePieceVisibility({
    innerRefs,
    activeIndex: active,
    caseKey: String(active),
    reducedMotion,
  });

  // A plain click opens the case with the image growing into its hero.
  const openCase = (
    event: MouseEvent<HTMLAnchorElement>,
    project: Project,
    sourceImage: string | null,
  ) => {
    if (
      reducedMotion ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    openCaseTransition({
      source: event.currentTarget,
      sourceImage,
      project,
      href: getProjectHref(project),
      navigate: (href) => router.push(href),
    });
  };

  // The pin, made once: remade later (when the media queries settle after
  // hydration), its spacer would push down the triggers further down the
  // page (the contact reveals, the footer coming out from under it) after
  // they had measured, and they would play off screen. Measured first.
  const pinRef = useRef<ScrollTrigger | null>(null);
  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section || count === 0) return;
      const pin = ScrollTrigger.create({
        trigger: section,
        pin: true,
        start: "top top",
        end: () => `+=${(count - 1) * window.innerHeight * SCROLL_PER_CASE}`,
        invalidateOnRefresh: true,
        refreshPriority: 1,
      });
      pinRef.current = pin;
      return () => {
        pinRef.current = null;
        pin.kill();
      };
    },
    { dependencies: [count], revertOnUpdate: true },
  );

  useGSAP(
    () => {
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage || count === 0) return;

      let position = 0;
      let shown = 0;

      const pointer = { x: 0, y: 0 };
      const onPointerMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const bounds = stage.getBoundingClientRect();
        pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
        pointer.y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
      };
      const onPointerLeave = () => {
        pointer.x = 0;
        pointer.y = 0;
      };
      const smooth = { x: 0, y: 0 };
      const movePieces = createPieceMotion(collage);
      const strength = desktop ? PARALLAX.desktop : PARALLAX.phone;

      const tick = (time: number, deltaTime: number) => {
        // One case per stretch of scroll: the stack eases to the nearest.
        const target = Math.round(
          (pinRef.current?.progress ?? 0) * (count - 1),
        );
        const frames = deltaTime / (1000 / 60);
        const follow = reducedMotion ? 1 : 1 - Math.pow(1 - FOLLOW, frames);
        position += (target - position) * follow;
        if (Math.abs(target - position) < 0.0005) position = target;

        const still = reducedMotion ? 0 : 1;
        const input = desktop ? pointer : tilt.current;
        const lag = 1 - Math.pow(0.9, frames);
        smooth.x += (input.x * still - smooth.x) * lag;
        smooth.y += (input.y * still - smooth.y) * lag;

        // Design px of the collage -> CSS px.
        const unit =
          (boxRefs.current[0]?.offsetWidth ?? collageSize.width) /
          collageSize.width;
        // Desktop stacks the cases top to bottom; phones side by side.
        const step = desktop
          ? { x: 0, y: STACK_GAP * stage.clientHeight }
          : { x: SIDE_GAP * stage.clientWidth, y: 0 };

        // The whole case leans with the cursor (or the tilt), like the
        // cases page; the pieces add their own travel on top.
        slideRefs.current.forEach((slide, index) => {
          if (!slide) return;
          const offset = index - position;
          const distance = Math.abs(offset);
          const near = Math.max(0, 1 - distance);
          const x = offset * step.x + strength.main * unit * smooth.x * near;
          const y = offset * step.y + strength.main * unit * smooth.y * near;
          const scale = 1 - AWAY_SCALE * Math.min(distance, 1);
          slide.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
          slide.style.visibility = distance > 1.25 ? "hidden" : "visible";
        });

        const offsets = movePieces({
          frames,
          time,
          still,
          // The cursor as it is (cases page); the tilt already eased.
          input: desktop ? pointer : smooth,
          // Nothing backs away from the cursor: no room made around it, no
          // push from the hovered piece.
          cursor: null,
          unit,
          amplitude: unit,
          parallax: strength.pieces,
          repel: null,
        });
        offsets.forEach(({ x, y }, index) => {
          const transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
          pieceRefs.current.forEach((pieces) => {
            const element = pieces?.[index];
            if (element) element.style.transform = transform;
          });
        });

        const nearest = Math.min(count - 1, Math.max(0, Math.round(position)));
        if (nearest !== shown) {
          setDirection(nearest > shown ? 1 : -1);
          shown = nearest;
          setActive(nearest);
        }
      };

      // Phones: a sideways swipe scrolls the page to the next (or previous)
      // case's stretch of the pin; a vertical one scrolls as usual.
      let swipe: { x: number; y: number } | null = null;
      const onTouchStart = (event: TouchEvent) => {
        const touch = event.touches[0];
        swipe =
          event.touches.length === 1 && touch
            ? { x: touch.clientX, y: touch.clientY }
            : null;
      };
      const onTouchEnd = (event: TouchEvent) => {
        const from = swipe;
        swipe = null;
        const touch = event.changedTouches[0];
        const pin = pinRef.current;
        if (desktop || !from || !touch || !pin || count < 2) return;
        const dx = touch.clientX - from.x;
        const dy = touch.clientY - from.y;
        if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * 1.2)
          return;
        const now = Math.round(pin.progress * (count - 1));
        const next = gsap.utils.clamp(0, count - 1, now + (dx < 0 ? 1 : -1));
        if (next === now) return;
        const goal = pin.start + ((pin.end - pin.start) * next) / (count - 1);
        const lenis = getLenis();
        if (lenis && !reducedMotion)
          lenis.scrollTo(goal, { duration: SWIPE_DURATION });
        else window.scrollTo({ top: goal });
      };

      // Runs only while the section is on screen.
      const observer = new IntersectionObserver(([entry]) => {
        gsap.ticker.remove(tick);
        if (entry.isIntersecting) gsap.ticker.add(tick);
      });
      observer.observe(section);
      stage.addEventListener("pointermove", onPointerMove);
      stage.addEventListener("pointerleave", onPointerLeave);
      stage.addEventListener("touchstart", onTouchStart, { passive: true });
      stage.addEventListener("touchend", onTouchEnd, { passive: true });
      return () => {
        observer.disconnect();
        gsap.ticker.remove(tick);
        stage.removeEventListener("pointermove", onPointerMove);
        stage.removeEventListener("pointerleave", onPointerLeave);
        stage.removeEventListener("touchstart", onTouchStart);
        stage.removeEventListener("touchend", onTouchEnd);
      };
    },
    { dependencies: [count, desktop, reducedMotion], revertOnUpdate: true },
  );

  const renderPieces = (
    project: CaseWithCollage,
    slideIndex: number,
    isActive: boolean,
    behind: boolean,
  ) => {
    const images = project.collage.pieces;
    if (!images) return null;
    return collage.pieces.map((piece, index) =>
      Boolean(piece.behind) === behind ? (
        <Link
          key={index}
          ref={(element) => {
            (pieceRefs.current[slideIndex] ??= [])[index] = element;
          }}
          href={getProjectHref(project)}
          tabIndex={-1}
          aria-hidden
          draggable={false}
          className={cn(
            "absolute will-change-transform",
            isActive && "pointer-events-auto",
          )}
          style={collageBoxStyle(piece, collageSize)}
          onPointerEnter={(event) => {
            if (isActive && event.pointerType === "mouse") onPieceEnter(index);
          }}
          onPointerLeave={() => onPieceLeave(index)}
          onClick={(event) => openCase(event, project, images[index])}
        >
          <div
            ref={(element) => {
              (innerRefs.current[slideIndex] ??= [])[index] = element;
            }}
            className="absolute inset-0 overflow-hidden"
            style={{ opacity: REST_OPACITY }}
          >
            <CollageImage
              src={images[index]}
              sizes="(min-width: 1024px) 21vw, 50vw"
            />
          </div>
        </Link>
      ) : null,
    );
  };

  return (
    <section
      ref={sectionRef}
      data-header-theme="light"
      aria-roledescription="carrossel"
      aria-label={HOME_PAGE.casesLabel}
      className="relative flex h-svh flex-col bg-black-graw text-white"
    >
      <div
        ref={stageRef}
        className="relative flex-1 overflow-hidden select-none [--u:min(calc(100vw/393),calc((100svh-var(--spacing)*132)/720))] lg:[--u:min(calc(100vw/1920),calc(100svh/1080))]"
      >
        {CASES.map((project, index) => {
          const isActive = index === active;
          const main =
            !desktop && project.collage.mainPortrait
              ? project.collage.mainPortrait
              : project.collage.main;
          return (
            <div
              key={project.slug}
              ref={(element) => {
                slideRefs.current[index] = element;
              }}
              aria-hidden={!isActive}
              className="pointer-events-none absolute inset-0 will-change-transform"
            >
              <div
                ref={(element) => {
                  boxRefs.current[index] = element;
                }}
                className="absolute top-[calc(50%-var(--u)*157)] left-[calc(50%-var(--u)*176.5)] aspect-[354/460] w-[calc(var(--u)*354)] lg:top-[calc(50%-var(--u)*327.5)] lg:left-[calc(50%-var(--u)*668)] lg:aspect-[1276/655] lg:w-[calc(var(--u)*1276)]"
              >
                {renderPieces(project, index, isActive, true)}
                <Link
                  href={getProjectHref(project)}
                  tabIndex={isActive ? 0 : -1}
                  aria-label={project.name}
                  className={cn(
                    "group absolute block overflow-hidden",
                    isActive && "pointer-events-auto",
                  )}
                  style={collageBoxStyle(collage.main, collageSize)}
                  onClick={(event) => openCase(event, project, main)}
                >
                  <CollageImage
                    src={main}
                    priority={index === 0}
                    className="transition-transform duration-700 ease-power3 group-hover:scale-[1.03]"
                  />
                </Link>
                {renderPieces(project, index, isActive, false)}
              </div>
            </div>
          );
        })}

        {/* Phones: the name and the counter in a row above the collage, and
            a bar at each side (Figma "Frame 35058"). */}
        <p
          aria-live="polite"
          className="absolute top-[calc(50%-var(--u)*211.5)] left-14 font-flex text-index uppercase lg:top-1/2 lg:left-62 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:-rotate-90"
        >
          <span className="sr-only">Case atual: </span>
          <SwapText direction={direction}>{current?.name ?? ""}</SwapText>
        </p>
        <div className="absolute top-[calc(50%-var(--u)*218)] right-15 flex items-center gap-7.25 font-flex text-counter-sm lg:top-1/2 lg:right-47 lg:w-44 lg:-translate-y-1/2 lg:flex-col lg:text-counter">
          <span className="text-red-graw lg:text-white">
            <Counter value={active + 1} minDigits={2} />
          </span>
          <span
            aria-hidden
            className="h-19 w-[0.5px] bg-white lg:h-[calc(var(--spacing)*0.611)] lg:w-full"
          />
          <span className="text-dim">
            <span className="sr-only">de </span>
            {pad(count)}
          </span>
        </div>
        <span
          aria-hidden
          className="absolute top-[calc(50%+var(--u)*32)] left-10.5 h-[calc(var(--u)*92)] w-2 rounded-full bg-ash lg:hidden"
        />
        <span
          aria-hidden
          className="absolute top-[calc(50%+var(--u)*32)] right-8.5 h-[calc(var(--u)*92)] w-2 rounded-full bg-ash lg:hidden"
        />
      </div>
      {band}
    </section>
  );
}

"use client";

import { HERO_REVEAL_SCROLL } from "@/features/hero-sword/utils/reveal";
import { isOpeningPage, TransitionLink } from "@/features/page-transition";
import { loopedScroll } from "@/features/scroll-loop";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { HeaderLogo } from "@/components/layout/header-logo";
import { HeaderTones } from "@/components/layout/header-tones";
import { SiteMenu } from "@/components/layout/site-menu";
import { ShuffleText } from "@/components/ui/shuffle-text";
import { CONTACT_LINK } from "@/constants/navigation";
import { DURATION, EASE, gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { scrollToTop } from "@/lib/smooth-scroll-provider";
import { cn } from "@/utils/cn";

const HIDE_AFTER = 120;

/** The page path without the trailing slash of the static export. */
const normalize = (pathname: string) => pathname.replace(/(.)\/$/, "$1");
const isHome = (pathname: string) => normalize(pathname) === "/";

/**
 * Pages with the first site's header (asked on 2026-12-02): the logo at the
 * left, "Menu" at the right and no "contato".
 */
const LOGO_LEFT_PAGES: readonly string[] = ["/studio"];
/** Height, in px, over which the two header tones blend at a section edge. */
const BLEND = 10;
const SHOWN = "none";
const HIDDEN = "linear-gradient(#0000,#0000)";

/**
 * The HOTBAR change from white to black (and back) along the section edge
 * itself: each header item holds both tones (`HeaderTones`), and each tone is
 * masked to the sections under the item that ask for it (`data-header-theme`:
 * "light" = white, "dark" = black). Where an edge crosses an item, it is one
 * tone above the edge and the other below, blended over `BLEND` px, so the
 * header mixes from one to the other as the page moves under it. Returns the
 * repaint, for every scroll and header move.
 */
function createToneBlend(header: HTMLElement) {
  const tones = gsap.utils.toArray<HTMLElement>("[data-header-tone]", header);
  const stacks = [...new Set(tones.map((tone) => tone.parentElement))].filter(
    (stack): stack is HTMLElement => stack !== null,
  );
  const sections = gsap.utils.toArray<HTMLElement>("[data-header-theme]");
  const painted = new Map<HTMLElement, string>();
  const mask = (tone: HTMLElement, value: string) => {
    if (painted.get(tone) === value) return;
    painted.set(tone, value);
    tone.style.maskImage = value;
    tone.style.setProperty("-webkit-mask-image", value);
  };

  // A section inside a box that clips at its own top (the page rising over
  // the home hero) only shows below that box's top.
  const clips = sections.map((section) =>
    section.closest<HTMLElement>("[data-reveal-clip]"),
  );

  return () => {
    const boxes = sections.map((section, index) => {
      const box = section.getBoundingClientRect();
      const clip = clips[index];
      if (!clip) return box;
      const top = Math.max(box.top, clip.getBoundingClientRect().top);
      const bottom = Math.max(top, box.bottom);
      return { top, bottom, height: bottom - top };
    });
    // The section drawn on top at a height: the last one there in the page
    // (the cover over the sticky hero, a band inside its section).
    const themeAt = (y: number) => {
      let theme = "light";
      boxes.forEach((box, index) => {
        if (box.height > 0 && y >= box.top && y < box.bottom)
          theme = sections[index].dataset.headerTheme ?? theme;
      });
      return theme;
    };

    stacks.forEach((stack) => {
      const box = stack.getBoundingClientRect();
      const above = themeAt(box.top);
      const below = themeAt(box.bottom - 1);
      let edge = -1;
      if (above !== below) {
        const crossings = boxes
          .flatMap((section) => [section.top, section.bottom])
          .filter((y) => y > box.top && y < box.bottom)
          .sort((a, b) => a - b);
        const crossing =
          crossings.find((y) => themeAt(y - 0.5) !== themeAt(y + 0.5)) ??
          box.top + box.height / 2;
        edge = crossing - box.top;
      }
      stack
        .querySelectorAll<HTMLElement>(":scope > [data-header-tone]")
        .forEach((tone) => {
          const name = tone.dataset.headerTone;
          if (edge < 0) {
            mask(tone, name === above ? SHOWN : HIDDEN);
            return;
          }
          const from = (edge - BLEND / 2).toFixed(1);
          const to = (edge + BLEND / 2).toFixed(1);
          mask(
            tone,
            name === above
              ? `linear-gradient(#000 ${from}px,#0000 ${to}px)`
              : `linear-gradient(#0000 ${from}px,#000 ${to}px)`,
          );
        });
    });
  };
}

export function Header() {
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuOpenRef = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const logoLeft = LOGO_LEFT_PAGES.includes(normalize(pathname));
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // On the home the logo takes the page back to its top (elsewhere it opens
  // the home). Modified clicks keep the link's own behavior.
  const onLogoClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      !isHome(pathname) ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    scrollToTop();
  };

  useEffect(() => {
    menuOpenRef.current = menuOpen;
  }, [menuOpen]);

  // First load: the logo and the menu button drop in, after the page starts.
  // When the site opens on the home, the hero shows alone: they wait for the
  // first scroll (or a Tab press, so the keyboard can reach them).
  useGSAP(
    () => {
      const row = "[data-header-row]";
      const items = "[data-header-item]";
      const media = gsap.matchMedia();
      media.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          reduce: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          // Hidden in the markup, so nothing shows before it drops in.
          if (context.conditions?.reduce) {
            gsap.set(row, { visibility: "visible" });
            return;
          }
          const dropIn = (delay: number) => {
            gsap.set(row, { visibility: "visible" });
            gsap.fromTo(
              items,
              { yPercent: -140, opacity: 0 },
              {
                yPercent: 0,
                opacity: 1,
                duration: DURATION.enter,
                ease: EASE.expo,
                stagger: 0.1,
                delay,
                // The classes own these again (the button fades with the menu).
                clearProps: "transform,opacity",
              },
            );
          };
          if (pathname !== "/" || !isOpeningPage()) {
            dropIn(0.5);
            return;
          }

          // Out of sight until then: the labels' letter rolls (Shuffle) show
          // their own text even in a hidden row, so they go transparent too.
          gsap.set(items, { yPercent: -140, opacity: 0 });
          let waiting = true;
          const reveal = (delay: number) => {
            if (!waiting) return;
            waiting = false;
            window.removeEventListener("keydown", onKeyDown);
            dropIn(delay);
          };
          const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Tab") reveal(0);
          };
          window.addEventListener("keydown", onKeyDown);
          const trigger = ScrollTrigger.create({
            start: HERO_REVEAL_SCROLL,
            end: "max",
            onEnter: (self) => {
              self.kill();
              reveal(0.25);
            },
          });
          return () => {
            trigger.kill();
            window.removeEventListener("keydown", onKeyDown);
          };
        },
      );
      return () => media.revert();
    },
    { scope: headerRef },
  );

  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header) return;

      // Header tone follows the sections underneath it, edge by edge.
      const paint = createToneBlend(header);
      paint();
      ScrollTrigger.addEventListener("refresh", paint);

      // Hide while scrolling down, show again on the way up. On a looping
      // page the scroll jumps back to the start: follow the unrolled one.
      // It stays while the page holds on a `[data-header-stay]` stretch (the
      // home hero, until "Projetos" comes up).
      const stay = document.querySelector<HTMLElement>("[data-header-stay]");
      const hideAfter = () =>
        stay
          ? Math.max(
              HIDE_AFTER,
              stay.getBoundingClientRect().bottom +
                window.scrollY -
                window.innerHeight,
            )
          : HIDE_AFTER;
      let hidden = false;
      let last = loopedScroll(window.scrollY);
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          paint();
          const scroll = loopedScroll(self.scroll());
          const direction = Math.sign(scroll - last);
          last = scroll;
          if (direction === 0) return;
          const shouldHide =
            direction === 1 && scroll > hideAfter() && !menuOpenRef.current;
          if (shouldHide === hidden) return;
          hidden = shouldHide;
          gsap.to(header, {
            yPercent: hidden ? -150 : 0,
            duration: DURATION.hover + 0.1,
            ease: EASE.out,
            overwrite: "auto",
            onUpdate: paint,
          });
        },
      });
      return () => ScrollTrigger.removeEventListener("refresh", paint);
    },
    { dependencies: [pathname], revertOnUpdate: true },
  );

  // A new page opens with the header in view, even when the last one had
  // hidden it on the way down (that slide runs in a scroll callback, which
  // the context above does not undo).
  useEffect(() => {
    const header = headerRef.current;
    if (header) gsap.set(header, { yPercent: 0, overwrite: "auto" });
  }, [pathname]);

  return (
    <>
      <header
        ref={headerRef}
        inert={menuOpen}
        className={cn(
          "pointer-events-none fixed inset-x-0 top-0 z-40 pt-24 pl-14 lg:pt-30 lg:pr-37 lg:pl-36",
          logoLeft && "lg:pt-29 lg:pr-46 lg:pl-50",
        )}
      >
        {/* Figma HOTBAR: "contato", the logo in the middle and "Menu"; phones
            keep the logo and "Menu" only. Each item holds both variants.
            The studio keeps the first site's header: the logo at the left
            and "Menu", no "contato". */}
        <div
          data-header-row
          className={cn(
            "invisible flex items-center justify-between",
            !logoLeft && "lg:grid lg:grid-cols-[1fr_auto_1fr]",
          )}
        >
          {!logoLeft && (
            <a
              href={CONTACT_LINK.href}
              target="_blank"
              rel="noopener noreferrer"
              data-header-item
              className="group pointer-events-auto hidden h-45 w-129 items-center justify-center text-nav transition-[scale] duration-300 ease-power3 active:scale-95 lg:flex lg:justify-self-start"
            >
              <HeaderTones>
                {() => <ShuffleText>{CONTACT_LINK.label}</ShuffleText>}
              </HeaderTones>
            </a>
          )}
          <TransitionLink
            href="/"
            data-header-item
            aria-label="The Graw, página inicial"
            className="pointer-events-auto block"
            onClick={onLogoClick}
          >
            <HeaderTones>{(tone) => <HeaderLogo tone={tone} />}</HeaderTones>
          </TransitionLink>
          <button
            ref={menuButtonRef}
            data-header-item
            type="button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            className={cn(
              "group pointer-events-auto flex h-35.5 w-101.75 items-center justify-center text-nav transition-[opacity,scale] duration-300 ease-power3 active:scale-95 lg:h-45 lg:w-129 lg:justify-self-end max-lg:text-hotbar",
              menuOpen && "opacity-0",
            )}
            onClick={() => setMenuOpen(true)}
          >
            <HeaderTones>{() => <ShuffleText>Menu</ShuffleText>}</HeaderTones>
          </button>
        </div>
      </header>
      <SiteMenu
        open={menuOpen}
        onClose={closeMenu}
        returnFocusRef={menuButtonRef}
      />
    </>
  );
}

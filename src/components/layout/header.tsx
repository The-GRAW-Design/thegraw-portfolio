"use client";

import { HERO_REVEAL_SCROLL } from "@/features/hero-sword/utils/reveal";
import { isOpeningPage, TransitionLink } from "@/features/page-transition";
import { loopedScroll } from "@/features/scroll-loop";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { HeaderLogo } from "@/components/layout/header-logo";
import { SiteMenu } from "@/components/layout/site-menu";
import { ShuffleText } from "@/components/ui/shuffle-text";
import { CONTACT_LINK } from "@/constants/navigation";
import { DURATION, EASE, gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

const HIDE_AFTER = 120;

export function Header() {
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuOpenRef = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const closeMenu = useCallback(() => setMenuOpen(false), []);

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

      // Header color follows the section underneath it.
      const sections = gsap.utils.toArray<HTMLElement>("[data-header-theme]");
      const line = () => header.offsetTop + header.offsetHeight / 2;
      header.dataset.theme = sections[0]?.dataset.headerTheme ?? "light";
      sections.forEach((section) => {
        ScrollTrigger.create({
          trigger: section,
          start: () => `top ${line()}px`,
          end: () => `bottom ${line()}px`,
          onToggle: (self) => {
            if (self.isActive)
              header.dataset.theme = section.dataset.headerTheme;
          },
        });
      });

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
          });
        },
      });
    },
    { dependencies: [pathname], revertOnUpdate: true },
  );

  return (
    <>
      <header
        ref={headerRef}
        inert={menuOpen}
        className="group/header pointer-events-none fixed inset-x-0 top-0 z-40 pt-24 pl-14 text-white transition-colors duration-300 data-[theme=dark]:text-black lg:pt-30 lg:pr-37 lg:pl-36"
      >
        {/* Figma HOTBAR: "contato", the logo in the middle and "Menu"; phones
            keep the logo and "Menu" only. */}
        <div
          data-header-row
          className="invisible flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr]"
        >
          <a
            href={CONTACT_LINK.href}
            target="_blank"
            rel="noopener noreferrer"
            data-header-item
            className="group pointer-events-auto hidden h-45 w-129 items-center justify-center text-nav transition-[scale] duration-300 ease-power3 active:scale-95 lg:flex lg:justify-self-start"
          >
            <ShuffleText>{CONTACT_LINK.label}</ShuffleText>
          </a>
          <TransitionLink
            href="/"
            data-header-item
            aria-label="The Graw, página inicial"
            className="pointer-events-auto block"
          >
            <HeaderLogo />
          </TransitionLink>
          <button
            ref={menuButtonRef}
            data-header-item
            type="button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            className={cn(
              "group pointer-events-auto flex h-35.5 w-101.75 items-center justify-center text-nav transition-[opacity,scale] duration-300 ease-power3 active:scale-95 max-lg:text-hotbar lg:h-45 lg:w-129 lg:justify-self-end",
              menuOpen && "opacity-0",
            )}
            onClick={() => setMenuOpen(true)}
          >
            <ShuffleText>Menu</ShuffleText>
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

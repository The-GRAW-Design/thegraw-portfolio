import Image from "next/image";
import { Fragment, type CSSProperties } from "react";
import { TransitionLink } from "@/features/page-transition";
import { HOME_PAGE } from "@/constants/pages";
import { cn } from "@/utils/cn";

/**
 * Each letter rolls on its own, one after the other from left to right,
 * `--i` steps apart. Quick: 0.25s each, 10ms apart, the whole label in about
 * half a second (asked twice on 2026-12-02; it was 0.4s and 22ms, the pace
 * of "Solicite sua proposta").
 *
 * The letters turn away to 89°, not 90°: a letter seen exactly edge-on has
 * no area, so the browser draws nothing for it ahead of time; turning back
 * from there, its first frames were not ready, and with a letter starting
 * every 10ms about half the frames of the roll's first 0.2s were skipped.
 */
const ROLL =
  "inline-block transition-[transform,translate,scale,rotate,opacity] duration-250 ease-power3 [transition-delay:calc(var(--i)*10ms)] motion-reduce:transition-none";

/** The small letters roll up and away… */
const ROLL_OUT =
  "group-hover:-translate-y-full group-hover:rotate-x-89 group-hover:opacity-0 group-focus-visible:-translate-y-full group-focus-visible:rotate-x-89 group-focus-visible:opacity-0";

/** …while the big ones roll in from below, growing to the Figma size. */
const ROLL_IN =
  "translate-y-1/2 scale-25 -rotate-x-89 opacity-0 group-hover:translate-y-0 group-hover:scale-100 group-hover:rotate-x-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:scale-100 group-focus-visible:rotate-x-0 group-focus-visible:opacity-100";

/** The label's words, each letter with its place in the roll (spaces too). */
function splitLetters(text: string) {
  let index = 0;
  return text.split(" ").map((word) => {
    const letters = Array.from(word, (char) => ({ char, index: index++ }));
    index++;
    return letters;
  });
}

const WORDS = splitLetters(HOME_PAGE.viewAllCases);

function RollingLetters({ className }: { className: string }) {
  return WORDS.map((letters, word) => (
    <Fragment key={word}>
      {word > 0 && " "}
      <span className="inline-block whitespace-nowrap">
        {letters.map(({ char, index }) => (
          <span
            key={index}
            className={cn(ROLL, className)}
            style={{ "--i": index } as CSSProperties}
          >
            {char}
          </span>
        ))}
      </span>
    </Fragment>
  ));
}

/**
 * Figma "Frame 35025": a band over a heavily blurred photo (167px; 132px on
 * phones, where it closes the cases screen), to all the projects. On hover
 * (Figma 3472:659) the letters roll over from left to right: each small one
 * rolls up and away while its big twin rolls in from below, centred, growing
 * to the Figma size.
 */
export function ViewAllCasesSection({ className }: { className?: string }) {
  return (
    <section
      data-header-theme="light"
      className={cn("relative shrink-0 bg-black-graw", className)}
    >
      <TransitionLink
        href="/cases/all"
        aria-label={HOME_PAGE.viewAllCases}
        className="group relative flex h-132 items-center justify-center overflow-hidden text-white lg:h-167"
      >
        <Image
          src={HOME_PAGE.viewAllImage}
          alt=""
          width={640}
          height={360}
          className="absolute -top-629 -left-262 h-1345 w-2390 max-w-none transition-transform duration-1000 ease-power3 will-change-transform group-hover:scale-110"
        />
        <span
          aria-hidden
          className="relative font-flex text-band perspective-[60rem]"
        >
          <RollingLetters className={ROLL_OUT} />
        </span>
        <span
          aria-hidden
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-flex text-band-xl whitespace-nowrap uppercase perspective-[60rem] max-lg:hidden"
        >
          <RollingLetters className={ROLL_IN} />
        </span>
      </TransitionLink>
    </section>
  );
}

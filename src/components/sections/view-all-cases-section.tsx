import Image from "next/image";
import { TransitionLink } from "@/features/page-transition";
import { HOME_PAGE } from "@/constants/pages";
import { cn } from "@/utils/cn";

/**
 * Both labels roll over the same drum. Slower than a plain hover (the user
 * asked on 2026-11-29), on an even ease so the growing and shrinking reads.
 */
const ROLL =
  "transition-[transform,translate,scale,rotate,opacity] duration-800 ease-power3 motion-reduce:transition-none";

/**
 * Figma "Frame 35025": a band over a heavily blurred photo (167px; 132px on
 * phones, where it closes the cases screen), to all the projects. On hover
 * (Figma 3472:659) the small label rolls up and away while the big one rolls
 * in from below, centred, growing to the Figma size.
 */
export function ViewAllCasesSection({ className }: { className?: string }) {
  return (
    <section
      data-header-theme="light"
      className={cn("relative shrink-0 bg-black-graw", className)}
    >
      <TransitionLink
        href="/cases/all"
        className="group relative flex h-132 items-center justify-center overflow-hidden text-white perspective-[60rem] lg:h-167"
      >
        <Image
          src={HOME_PAGE.viewAllImage}
          alt=""
          width={640}
          height={360}
          className="absolute -top-629 -left-262 h-1345 w-2390 max-w-none blur-band transition-transform duration-1000 ease-power3 group-hover:scale-110"
        />
        <span
          className={cn(
            "relative font-flex text-band group-hover:-translate-y-full group-hover:rotate-x-90 group-hover:opacity-0 group-focus-visible:-translate-y-full group-focus-visible:rotate-x-90 group-focus-visible:opacity-0",
            ROLL,
          )}
        >
          {HOME_PAGE.viewAllCases}
        </span>
        <span
          aria-hidden
          className={cn(
            "absolute inset-x-0 top-1/2 text-center font-flex text-band-xl whitespace-nowrap uppercase opacity-0 max-lg:hidden",
            "-translate-y-1/4 scale-25 -rotate-x-90 group-hover:-translate-y-1/2 group-hover:scale-100 group-hover:rotate-x-0 group-hover:opacity-100 group-focus-visible:-translate-y-1/2 group-focus-visible:scale-100 group-focus-visible:rotate-x-0 group-focus-visible:opacity-100",
            ROLL,
          )}
        >
          {HOME_PAGE.viewAllCases}
        </span>
      </TransitionLink>
    </section>
  );
}

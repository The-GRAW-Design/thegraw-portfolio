import { isOpeningPage } from "@/features/page-transition";

/** Phones show the hero's words and sword right away. */
const DESKTOP = "(min-width: 64rem)";

/**
 * Whether the home hero waits for the first scroll to bring in its words and
 * the sword: only on desktop, when the site opens on the home. Otherwise they
 * come in on load (back from another page, or on phones).
 */
export function heroWaitsForScroll() {
  return isOpeningPage() && window.matchMedia(DESKTOP).matches;
}

/**
 * Seconds before each hero unit moves (the title, then each line): on the
 * first scroll, or on load.
 */
export const HERO_WORD_DELAYS = {
  scroll: [0, 0.35, 0.45],
  load: [0.5, 0.9, 1],
} as const;

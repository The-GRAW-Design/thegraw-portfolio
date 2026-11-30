/** Layout breakpoints (globals.css): tablets from `sm`, desktop from `lg`. */
const TABLET = "(min-width: 40rem)";
const DESKTOP = "(min-width: 64rem)";

/** Width of the Figma frames: desktop 1920, phones 393. */
const DESKTOP_FRAME = 1920;
const MOBILE_FRAME = 393;

/**
 * CSS px of one Figma px at the current width, the same as `--spacing`:
 * the 1920 frame scaled on desktop, the 393 frame scaled on tablets, 1 on
 * phones.
 */
export function designUnit() {
  if (window.matchMedia(DESKTOP).matches)
    return window.innerWidth / DESKTOP_FRAME;
  if (window.matchMedia(TABLET).matches)
    return window.innerWidth / MOBILE_FRAME;
  return 1;
}

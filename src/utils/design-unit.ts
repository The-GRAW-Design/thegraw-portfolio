import { DESKTOP_QUERY, TABLET_QUERY } from "@/constants/breakpoints";

/** Width of the Figma frames: desktop 1920, phones 393. */
const DESKTOP_FRAME = 1920;
const MOBILE_FRAME = 393;

/**
 * CSS px of one Figma px at the current width, the same as `--spacing`:
 * the 1920 frame scaled on desktop, the 393 frame scaled on tablets, 1 on
 * phones.
 */
export function designUnit() {
  if (window.matchMedia(DESKTOP_QUERY).matches)
    return window.innerWidth / DESKTOP_FRAME;
  if (window.matchMedia(TABLET_QUERY).matches)
    return window.innerWidth / MOBILE_FRAME;
  return 1;
}

/**
 * Touch screens (no fine pointer: phones, tablets) draw the full-screen
 * WebGL layers (hero sword, dither) at most this often, also on 90/120 Hz
 * screens, where they would otherwise draw twice as often for the same
 * motion. The sword still draws every frame while the page scrolls, to keep
 * to it.
 */
export const TOUCH_FRAME_SECONDS = 1 / 60;

/** Slack, so a 60 Hz frame that comes a little early still draws. */
export const FRAME_SLACK_SECONDS = 0.002;

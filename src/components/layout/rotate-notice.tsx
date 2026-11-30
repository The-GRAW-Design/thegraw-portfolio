import { ROTATE_NOTICE } from "@/constants/site";

/**
 * Phones and tablets held sideways: the site is made for them upright and
 * a browser cannot lock the rotation (Safari ignores it), so this notice
 * covers the page until the device turns back (asked on 2026-11-29). Hidden
 * everywhere else, and on computers whatever the window shape. Sized by the
 * screen height, since the page units are made for the upright width.
 */
export function RotateNotice() {
  return (
    <div
      role="alert"
      className="fixed inset-0 z-100 hidden touch-none flex-col items-center justify-center gap-[6svh] bg-black-graw px-[8svh] text-center text-white-graw touch-landscape:flex"
    >
      {/* A phone turning upright. */}
      <svg
        aria-hidden
        viewBox="0 0 24 40"
        className="h-[22svh] animate-turn-upright motion-reduce:animate-none"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <rect x="1" y="1" width="22" height="38" rx="4" />
        <path d="M9 35h6" strokeLinecap="round" />
      </svg>
      <div className="flex flex-col gap-[2svh]">
        <p className="font-gothic text-notice uppercase">
          {ROTATE_NOTICE.title}
        </p>
        <p className="font-flex text-notice-copy">{ROTATE_NOTICE.copy}</p>
      </div>
    </div>
  );
}

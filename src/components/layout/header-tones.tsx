import type { ReactNode } from "react";

export type HeaderTone = "light" | "dark";

const TONES: readonly HeaderTone[] = ["light", "dark"];

type HeaderTonesProps = {
  /** The item in one tone: white ("branco") or black ("preto"). */
  children: (tone: HeaderTone) => ReactNode;
};

/**
 * Both Figma HOTBAR variants of a header item (Property 1 = branco / preto),
 * stacked in its link or button: the header masks each one to where the
 * sections under it ask for it (`data-header-theme`). Until it does, the
 * white one shows. The black copy is only drawn: it is hidden from assistive
 * tech, and its label rolls with the white one (same link or button).
 */
export function HeaderTones({ children }: HeaderTonesProps) {
  return (
    <span className="grid place-items-center">
      {TONES.map((tone) => (
        <span
          key={tone}
          data-header-tone={tone}
          aria-hidden={tone === "dark" || undefined}
          className={
            tone === "light"
              ? "col-start-1 row-start-1 text-white"
              : "col-start-1 row-start-1 [mask-image:linear-gradient(#0000,#0000)] text-black"
          }
        >
          {children(tone)}
        </span>
      ))}
    </span>
  );
}

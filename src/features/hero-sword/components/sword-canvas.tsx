"use client";

import { useRef } from "react";
import { useSwordScene } from "@/features/hero-sword/hooks/use-sword-scene";
import { useDeviceTilt } from "@/hooks/use-device-tilt";
import { useMediaQuery } from "@/hooks/use-media-query";

/**
 * Fixed, see-through layer over the hero stack, under the header. It spans
 * the large viewport, so a phone's browser bars showing or hiding never
 * resize it (a resize clears the WebGL canvas).
 */
export function SwordCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  // Phones: the sword follows the tilt of the phone instead of a cursor.
  const touch = !useMediaQuery("(pointer: fine)");
  const tilt = useDeviceTilt(touch);
  useSwordScene(containerRef, tilt);

  return (
    <div
      ref={containerRef}
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-30 h-lvh"
    />
  );
}

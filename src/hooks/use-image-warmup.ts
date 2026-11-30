"use client";

import { useEffect } from "react";

/** Images fetched at once: the next ones in page order arrive first. */
const CONCURRENCY = 2;
/** Longest wait for an idle moment before the warm-up starts anyway (ms). */
const IDLE_TIMEOUT = 1200;

type NetworkInformation = { saveData?: boolean };

/**
 * Fetches `sources` in the background, in order and a couple at a time,
 * once the page has loaded, so the lazy images further down are already in
 * the browser cache when the scroll reaches them (instead of starting to
 * load only then). Skipped when the visitor asked to save data.
 */
export function useImageWarmup(sources: readonly string[]) {
  const key = sources.join("\n");

  useEffect(() => {
    const queue = key ? key.split("\n") : [];
    const connection = (
      navigator as Navigator & {
        connection?: NetworkInformation;
      }
    ).connection;
    if (!queue.length || connection?.saveData) return;

    let cancelled = false;
    // Kept until the page goes, so the fetched images stay in memory.
    const warmed: HTMLImageElement[] = [];

    const next = () => {
      const src = queue.shift();
      if (cancelled || !src) return;
      const image = new Image();
      image.decoding = "async";
      image.fetchPriority = "low";
      image.onload = image.onerror = next;
      image.src = src;
      warmed.push(image);
    };
    const start = () => {
      for (let lane = 0; lane < CONCURRENCY; lane++) next();
    };

    // After the page's own first images, when the browser has a moment.
    let idle = 0;
    let timer = 0;
    const schedule = () => {
      // Safari has no requestIdleCallback.
      if (typeof window.requestIdleCallback === "function")
        idle = window.requestIdleCallback(start, { timeout: IDLE_TIMEOUT });
      else timer = window.setTimeout(start, 200);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
      warmed.forEach((image) => {
        image.onload = image.onerror = null;
      });
    };
  }, [key]);
}

"use client";

import { useEffect, useRef } from "react";
import type {
  DitherFrame,
  DitherPalette,
  DitherQuantize,
} from "@/features/dither-image/types";
import {
  BAYER_SIZE,
  createBayerThresholds,
} from "@/features/dither-image/utils/bayer";
import {
  ditherCellSize,
  layoutCellScale,
  figmaLuma,
  quantizeChannel,
} from "@/features/dither-image/utils/color";
import { containerToImageUv } from "@/features/dither-image/utils/frame";
import { hash2d } from "@/features/dither-image/utils/hash";
import {
  rampPosition,
  resolvePalette,
  scatterColor,
} from "@/features/dither-image/utils/palette";

type DitherFallbackProps = {
  src: string;
  palette?: DitherPalette;
  rampSource: boolean;
  pixelSize: number;
  opacity: number;
  offset: number;
  scatter: number;
  scatterLift: number;
  quantize: DitherQuantize;
  levels: number;
  brightness: number;
  contrast: number;
  frame: DitherFrame;
};

const MAX_DPR = 2;
/** Longest stretch of drawing before the page gets the thread back. */
const SLICE_MS = 12;

/**
 * Static render on a 2D canvas (no WebGL on a GPU, or reduced motion): the
 * same Figma gradient map and quantization as the shader, without motion.
 */
export function DitherFallback({
  src,
  palette,
  rampSource,
  pixelSize,
  opacity,
  offset,
  scatter,
  scatterLift,
  quantize,
  levels,
  brightness,
  contrast,
  frame,
}: DitherFallbackProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !container || !context) return;

    let cancelled = false;
    let source: ImageData | null = null;
    let frameRequest = 0;
    let sliceTimer = 0;
    let job = 0;
    let drawnKey = "";
    const resolved = palette ? resolvePalette(palette) : null;
    const thresholds = createBayerThresholds();

    const draw = () => {
      if (!source) return;
      const pixels = source;
      const { width, height } = container.getBoundingClientRect();
      if (!width || !height) return;

      const dpr = Math.min(window.devicePixelRatio, MAX_DPR);
      const canvasWidth = Math.round(width * dpr);
      const canvasHeight = Math.round(height * dpr);
      const { cell, subsamples: cellSubsamples } = ditherCellSize(
        pixelSize * layoutCellScale(),
        dpr,
      );
      const subsamples = quantize === "ordered" ? cellSubsamples : 1;
      // A resize that keeps the same canvas gives the same picture.
      const key = `${canvasWidth}x${canvasHeight}/${cell}/${subsamples}`;
      if (key === drawnKey) return;
      drawnKey = key;

      const current = ++job;
      window.clearTimeout(sliceTimer);
      const output = new ImageData(canvasWidth, canvasHeight);
      const alpha = Math.round(opacity * 255);
      const sampleCell = Math.max(cell, 1);
      let y = 0;

      // Row by row in short slices, so the page never stalls on it; the
      // canvas changes once, when the whole picture is ready.
      const drawSlice = () => {
        if (cancelled || current !== job) return;
        const sliceEnd = performance.now() + SLICE_MS;
        for (; y < canvasHeight && performance.now() < sliceEnd; y++) {
          drawRow(y);
        }
        if (y < canvasHeight) {
          sliceTimer = window.setTimeout(drawSlice, 0);
          return;
        }
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        context.putImageData(output, 0, 0);
      };

      const drawRow = (y: number) => {
        for (let x = 0; x < canvasWidth; x++) {
          // Same as the shader: gradient map once per pixel (or coarse cell),
          // or the source's own color without a palette.
          const cellX = Math.floor(x / sampleCell);
          const cellY = Math.floor(y / sampleCell);
          const [u, v] = containerToImageUv(
            ((cellX + 0.5) * sampleCell) / canvasWidth,
            ((cellY + 0.5) * sampleCell) / canvasHeight,
            frame,
            canvasWidth,
            canvasHeight,
            pixels.width,
            pixels.height,
          );
          const sx = Math.min(
            pixels.width - 1,
            Math.max(0, Math.floor(u * pixels.width)),
          );
          const sy = Math.min(
            pixels.height - 1,
            Math.max(0, Math.floor(v * pixels.height)),
          );
          const index = (sy * pixels.width + sx) * 4;
          const rgb = [
            pixels.data[index] / 255,
            pixels.data[index + 1] / 255,
            pixels.data[index + 2] / 255,
          ] as const;
          const mapped = resolved
            ? scatterColor(
                resolved,
                rampSource
                  ? rampPosition(resolved, rgb)
                  : figmaLuma(...rgb) - offset,
                (hash2d(cellX, cellY) - 0.5) * scatter,
                scatterLift,
              )
            : rgb;
          const sum = [0, 0, 0];

          for (let j = 0; j < subsamples; j++) {
            for (let i = 0; i < subsamples; i++) {
              const subX = Math.floor((x + (i + 0.5) / subsamples) / cell);
              const subY = Math.floor((y + (j + 0.5) / subsamples) / cell);
              const threshold =
                thresholds[
                  (subY % BAYER_SIZE) * BAYER_SIZE + (subX % BAYER_SIZE)
                ];
              for (let channel = 0; channel < 3; channel++) {
                sum[channel] += quantizeChannel(
                  mapped[channel],
                  quantize,
                  levels,
                  threshold,
                  brightness,
                  contrast,
                );
              }
            }
          }

          const out = (y * canvasWidth + x) * 4;
          const count = subsamples * subsamples;
          output.data[out] = (sum[0] / count) * 255;
          output.data[out + 1] = (sum[1] / count) * 255;
          output.data[out + 2] = (sum[2] / count) * 255;
          output.data[out + 3] = alpha;
        }
      };

      drawSlice();
    };

    const scheduleDraw = () => {
      cancelAnimationFrame(frameRequest);
      frameRequest = requestAnimationFrame(draw);
    };

    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      if (cancelled) return;
      const reader = document.createElement("canvas");
      reader.width = image.naturalWidth;
      reader.height = image.naturalHeight;
      const readerContext = reader.getContext("2d", {
        willReadFrequently: true,
      });
      if (!readerContext) return;
      readerContext.drawImage(image, 0, 0);
      source = readerContext.getImageData(0, 0, reader.width, reader.height);
      draw();
    };
    image.src = src;

    const resizeObserver = new ResizeObserver(scheduleDraw);
    resizeObserver.observe(container);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameRequest);
      window.clearTimeout(sliceTimer);
      resizeObserver.disconnect();
    };
  }, [
    src,
    palette,
    rampSource,
    pixelSize,
    opacity,
    offset,
    scatter,
    scatterLift,
    quantize,
    levels,
    brightness,
    contrast,
    frame,
  ]);

  return (
    <canvas ref={canvasRef} className="absolute inset-0 block size-full" />
  );
}

import type {
  DitherPalette,
  ResolvedPalette,
  RGB,
} from "@/features/dither-image/types";

export const MAX_PALETTE_STOPS = 4;

/** Reads a theme color token from CSS and returns it as 0–1 sRGB. */
function readTokenColor(context: CanvasRenderingContext2D, token: string): RGB {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(`--color-${token}`)
    .trim();
  if (!value) throw new Error(`Unknown color token: ${token}`);

  context.clearRect(0, 0, 1, 1);
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

export function resolvePalette(palette: DitherPalette): ResolvedPalette {
  if (palette.length < 2 || palette.length > MAX_PALETTE_STOPS) {
    throw new Error(`A dither palette needs 2–${MAX_PALETTE_STOPS} stops.`);
  }
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("2D canvas is not available.");

  return {
    colors: palette.map((stop) => readTokenColor(context, stop.token)),
    positions: palette.map((stop) => stop.position),
  };
}

/**
 * Where a color already on the ramp sits along it (0–1): the closest point
 * of its segments. Mirrors `rampPosition` in the shader.
 */
export function rampPosition(palette: ResolvedPalette, rgb: RGB) {
  const { colors, positions } = palette;
  let best = Infinity;
  let position = 0;
  for (let i = 0; i < colors.length - 1; i++) {
    const a = colors[i];
    const d = colors[i + 1].map((value, k) => value - a[k]);
    const length = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    const along =
      length > 1e-6
        ? Math.min(
            1,
            Math.max(
              0,
              ((rgb[0] - a[0]) * d[0] +
                (rgb[1] - a[1]) * d[1] +
                (rgb[2] - a[2]) * d[2]) /
                length,
            ),
          )
        : 0;
    const distance = rgb.reduce(
      (sum, value, k) => sum + (value - (a[k] + along * d[k])) ** 2,
      0,
    );
    if (distance < best) {
      best = distance;
      position = positions[i] + along * (positions[i + 1] - positions[i]);
    }
  }
  return position;
}

/** Figma "Gradient map" ramp, mixed in sRGB. Mirrors `gradientMap` in the shader. */
export function gradientMap(palette: ResolvedPalette, t: number): RGB {
  const { colors, positions } = palette;
  if (t <= positions[0]) return colors[0];

  for (let i = 0; i < positions.length - 1; i++) {
    const end = positions[i + 1];
    if (t <= end) {
      const start = positions[i];
      const f = (t - start) / Math.max(end - start, 1e-5);
      const [r0, g0, b0] = colors[i];
      const [r1, g1, b1] = colors[i + 1];
      return [r0 + (r1 - r0) * f, g0 + (g1 - g0) * f, b0 + (b1 - b0) * f];
    }
  }
  return colors[colors.length - 1];
}

/**
 * A cell's color: its place on the ramp moved by its scatter, of which only
 * `lift` may brighten it. Mirrors the scatter in the bake shader.
 */
export function scatterColor(
  palette: ResolvedPalette,
  position: number,
  scatter: number,
  lift: number,
): RGB {
  const at = (t: number) => gradientMap(palette, Math.min(1, Math.max(0, t)));
  const moved = at(position + scatter);
  if (lift >= 1) return moved;
  const luma = ([r, g, b]: RGB) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma(moved) > luma(at(position))
    ? at(position + scatter * lift)
    : moved;
}

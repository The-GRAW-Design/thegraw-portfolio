import type { ImageLoaderProps } from "next/image";
import VARIANTS from "@/constants/image-variants.json";

type Variants = Record<string, { widths: readonly number[] }>;

const IMAGES: Variants = VARIANTS.images;
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * `next/image` loader of the static export: the copy of the image made at
 * the requested width by `image-variants.mjs`, or the next wider one; the
 * original past the widest (and for files without copies, like SVGs).
 */
export default function imageLoader({ src, width }: ImageLoaderProps) {
  const path = src.startsWith(BASE_PATH) ? src.slice(BASE_PATH.length) : src;
  const copy = IMAGES[path]?.widths.find((available) => available >= width);
  if (!copy) return src;
  return `${BASE_PATH}/sized${path.replace(/\.(\w+)$/, `.w${copy}.$1`)}`;
}

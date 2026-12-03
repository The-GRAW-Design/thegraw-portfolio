// Smaller copies of the site's images, for the `srcset` of `next/image`
// (see `src/lib/image-loader.ts`): the static export has no image server, so
// they are made here and committed with the originals. `npm run images` makes
// the missing or outdated ones; it also runs before every build and dev
// server, where it only checks when nothing changed.
//
// Each raster image in `public/images` gets a copy at every width of
// `IMAGE_WIDTHS` below its own, in its own format, at
// `public/sized/<its path>.w<width>.<ext>`, unless the copy would weigh as
// much as the original. `src/constants/image-variants.json` holds the widths
// (`next.config.ts` takes its image sizes from there) and, per image, a hash
// of its file (a replaced image gets new copies) and the widths it has
// copies at (wider requests get the original).

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Widths of the copies, and the image sizes of `next.config.ts`. */
const IMAGE_WIDTHS = [320, 480, 640, 960, 1280, 1920, 2560, 3840];

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT, "public");
const SOURCE_DIR = path.join(PUBLIC_DIR, "images");
const OUTPUT_DIR = path.join(PUBLIC_DIR, "sized");
const MANIFEST = path.join(ROOT, "src", "constants", "image-variants.json");
const RASTER = /\.(avif|webp|png|jpe?g)$/i;

/**
 * Encoders per format, by quality (100: lossless). Each copy takes the lowest
 * quality of `QUALITIES` that keeps it within `MIN_PSNR` of the original
 * scaled down (a difference the eye does not catch); fine noise, like the
 * dither's, may need it lossless.
 */
const ENCODE = {
  avif: (image, quality) =>
    image.avif(quality === 100 ? { lossless: true } : { quality, effort: 4 }),
  webp: (image, quality) =>
    image.webp(
      quality === 100 ? { lossless: true, effort: 4 } : { quality, effort: 5 },
    ),
  png: (image) => image.png({ compressionLevel: 9 }),
  jpg: (image, quality) => image.jpeg({ quality, mozjpeg: true }),
  jpeg: (image, quality) => image.jpeg({ quality, mozjpeg: true }),
};
const QUALITIES = {
  avif: [62, 70, 78, 86, 94, 100],
  webp: [82, 88, 94, 100],
  png: [100],
  jpg: [82, 88, 94],
  jpeg: [82, 88, 94],
};
const MIN_PSNR = 40;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return RASTER.test(entry.name) ? [full] : [];
  });
}

/** The URL path (`/images/a/b.avif`) of a file in `public`. */
const urlPath = (file) =>
  "/" + path.relative(PUBLIC_DIR, file).split(path.sep).join("/");

/** The file of the copy of `url` at `width` (see `image-loader.ts`). */
const variantFile = (url, width) =>
  path.join(
    OUTPUT_DIR,
    ...url
      .replace(/\.(\w+)$/, `.w${width}.$1`)
      .split("/")
      .filter(Boolean),
  );

const hashOf = (file) =>
  createHash("sha1").update(fs.readFileSync(file)).digest("hex").slice(0, 12);

const readManifest = () =>
  fs.existsSync(MANIFEST)
    ? JSON.parse(fs.readFileSync(MANIFEST, "utf8"))
    : { widths: [], images: {} };

/** Peak signal-to-noise ratio (dB) of two same-size raw RGB buffers. */
function psnr(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return 10 * Math.log10((255 * 255) / Math.max(sum / a.length, 1e-9));
}

const { default: sharp } = await import("sharp");
const previous = readManifest();
const sameWidths = previous.widths.join() === IMAGE_WIDTHS.join();
const images = {};
const wanted = new Set();
let made = 0;

for (const file of walk(SOURCE_DIR).sort()) {
  const url = urlPath(file);
  const hash = hashOf(file);
  const before = previous.images[url];
  // Unchanged since the last run, with all its copies: nothing to do.
  if (
    sameWidths &&
    before?.hash === hash &&
    before.widths.every((width) => fs.existsSync(variantFile(url, width)))
  ) {
    images[url] = before;
    before.widths.forEach((width) => wanted.add(variantFile(url, width)));
    continue;
  }

  const { width } = await sharp(file).metadata();
  const ext = path.extname(file).slice(1).toLowerCase();
  const size = fs.statSync(file).size;
  const widths = [];
  for (const target of IMAGE_WIDTHS.filter((target) => target < width)) {
    // Keep the colour profile, so a copy shows the colours of its original.
    const resized = () =>
      sharp(file).keepIccProfile().resize({ width: target });
    // Compared as seen: transparent pixels count as black in both.
    const reference = await resized().flatten().raw().toBuffer();
    let encoded;
    for (const quality of QUALITIES[ext]) {
      encoded = await ENCODE[ext](resized(), quality).toBuffer();
      const decoded = await sharp(encoded).flatten().raw().toBuffer();
      if (psnr(reference, decoded) >= MIN_PSNR) break;
    }
    // No lighter than the original: the original serves that width too.
    if (encoded.length >= size) continue;
    const out = variantFile(url, target);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, encoded);
    wanted.add(out);
    widths.push(target);
    made++;
  }
  images[url] = { hash, widths };
}

// Copies of images that were removed, renamed or changed.
let removed = 0;
if (fs.existsSync(OUTPUT_DIR)) {
  for (const file of walk(OUTPUT_DIR)) {
    if (wanted.has(file)) continue;
    fs.rmSync(file);
    removed++;
  }
}

fs.writeFileSync(
  MANIFEST,
  `${JSON.stringify({ widths: IMAGE_WIDTHS, images }, null, 2)}
`,
);
console.log(
  `Image copies: ${made} made, ${removed} removed, ${Object.keys(images).length} images.`,
);

import type { DitherFrame, DitherImageProps } from "@/features/dither-image";
import { asset } from "@/utils/asset";

type DitherPreset = Omit<DitherImageProps, "alt" | "animation" | "className">;

/** Plain cover of the container, used on small screens. */
const COVER_FRAME: DitherFrame = { x: 0, y: 0, width: 1, height: 1 };

/**
 * Figma "Desktop - 2" (site 2.0): the knight with the banner, 2500×2276 at
 * (-153, -424) in the 1920×1080 frame; phones: 401×852 at (-6, 0) in the
 * 393×852 frame.
 */
const HERO_FRAME: DitherFrame = {
  x: -0.07969,
  y: -0.39259,
  width: 1.30208,
  height: 2.10741,
};

/**
 * Figma "Desktop - 2" / "Desktop - 3" (and the phone hero), exactly: gradient
 * map white → blood → char (offset 0, scatter 0), then Dither: Bayer 16x16,
 * per channel, 7 levels, brightness 82%, contrast 1, pixel size 1.
 */
export const HERO_DITHER: DitherPreset = {
  src: asset("/images/home/hero-banner.webp"),
  palette: [
    { token: "white", position: 0 },
    { token: "blood", position: 0.5 },
    { token: "char", position: 1 },
  ],
  pixelSize: 1,
  quantize: "ordered",
  levels: 7,
  // Phones: a fainter grain, half the step between levels (asked on
  // 2026-12-03).
  mobileLevels: 13,
  brightness: 82,
  contrast: 1,
  frame: HERO_FRAME,
  mobileFrame: { x: -0.01527, y: 0, width: 1.02036, height: 1 },
};

/**
 * Test (2026-11-26): the home hero with the user's 4 s looping video (the
 * knight holding up a waving banner, embers drifting) instead of the image.
 * The video already carries its colors, so only the dither applies (same
 * Bayer 16x16, 7 levels, pixel size 1): no gradient map, neutral brightness
 * and contrast. The 16:9 video covers the screen; its first frame is the
 * still it starts from (and the static fallback). AV1 where the browser
 * plays it (a third of the H.264 file, 47 dB from it).
 */
export const HERO_VIDEO_DITHER: DitherPreset = {
  src: asset("/images/home/hero-video-poster.webp"),
  video: asset("/videos/hero-fluid-loop.mp4"),
  videoAv1: asset("/videos/hero-fluid-loop-av1.mp4"),
  pixelSize: 1,
  quantize: "ordered",
  levels: 7,
  // Phones: a fainter grain, half the step between levels (asked on
  // 2026-12-03).
  mobileLevels: 13,
  brightness: 100,
  contrast: 1,
  frame: COVER_FRAME,
  mobileFrame: COVER_FRAME,
};

/** 404: the home hero, on a single screen like it. */
export const NOT_FOUND_DITHER: DitherPreset = HERO_DITHER;

/** Figma "Footer": image at 29% over RED GRAW, offset −15%, scatter 50%, then Pixelate (2px, 16 levels). */
export const FOOTER_DITHER: DitherPreset = {
  src: asset("/images/shared/footer-figure.webp"),
  palette: [
    { token: "white", position: 0 },
    { token: "red-graw", position: 0.5 },
    { token: "black", position: 1 },
  ],
  // Visible pixels: 3px cells (Figma pixelates at 2px).
  pixelSize: 3.75,
  opacity: 0.29,
  offset: -0.15,
  scatter: 0.5,
  quantize: "posterize",
  levels: 16,
  // Image rectangle 1920×3227 at (0, -297) in the 1920×937 frame.
  frame: { x: 0, y: -0.31697, width: 1, height: 3.44397 },
  mobileFrame: COVER_FRAME,
};

/**
 * Figma "all projects" footer: the same figure at 6% over BLACK GRAW, mapped
 * white → #d1d1d1 → black, offset −15%, scatter 50%, then Pixelate.
 */
export const FOOTER_DARK_DITHER: DitherPreset = {
  ...FOOTER_DITHER,
  palette: [
    { token: "white", position: 0 },
    { token: "mist", position: 0.5 },
    { token: "black", position: 1 },
  ],
  opacity: 0.06,
  // Image rectangle 1920×3227 at (0, -297) in the 1920×608 frame.
  frame: { x: 0, y: -0.48849, width: 1, height: 5.30757 },
};

/**
 * Figma home "Projetos" (1920×617, phones 393×412): image mapped white →
 * #dfdfdf → #fefefe, offset −15%, scatter 50%, a light grain behind the title.
 */
export const PROJECTS_INTRO_DITHER: DitherPreset = {
  src: asset("/images/home/case-studies-texture.webp"),
  palette: [
    { token: "white", position: 0 },
    { token: "fog", position: 0.5 },
    { token: "snow", position: 1 },
  ],
  pixelSize: 1,
  offset: -0.15,
  scatter: 0.5,
  quantize: "none",
  frame: { x: -0.1262, y: -1.6694, width: 1.2523, height: 5.2269 },
  // 438×851 at (-29, 0) in the 393×412 phone frame.
  mobileFrame: { x: -0.07379, y: 0, width: 1.1145, height: 2.06553 },
};

/**
 * Figma home "Frame 81" (1920×788, phones 393×852): the "Projetos" grain on
 * another photo, 2336×1314 at (-208, -220); phones 1526×858 at (-594, 0).
 */
export const CONTACT_DITHER: DitherPreset = {
  ...PROJECTS_INTRO_DITHER,
  src: asset("/images/home/contact-texture.webp"),
  frame: { x: -0.10833, y: -0.27919, width: 1.21667, height: 1.66751 },
  mobileFrame: { x: -1.5125, y: 0, width: 3.88295, height: 1.00704 },
};

/**
 * Site 2.0 footer (Figma home "Footer", 1920×608; phones 393×612): the dark
 * footer grain, the figure 509×856 at (-55, -4) on phones.
 */
export const FOOTER_GRAW_DITHER: DitherPreset = {
  ...FOOTER_DARK_DITHER,
  mobileFrame: { x: -0.13995, y: -0.00654, width: 1.29517, height: 1.39869 },
};

/**
 * Figma "Studio" team frames: image at 14% over BLACK GRAW, offset −15%,
 * scatter 50%, in a 1920×1080 box from the top (phones: the 393×102 band
 * under the photo).
 */
export const STUDIO_DITHER: DitherPreset = {
  src: asset("/images/studio/hero-texture.webp"),
  palette: [
    { token: "black", position: 0 },
    { token: "silver", position: 0.5 },
    { token: "black", position: 1 },
  ],
  pixelSize: 1,
  opacity: 0.14,
  offset: -0.15,
  scatter: 0.5,
  quantize: "none",
  frame: { x: -0.0576, y: -0.4935, width: 1.1152, height: 2.9861 },
  mobileFrame: COVER_FRAME,
};

/**
 * Site 2.0 studio panels (Figma "Frame 35052/35053/35054", 1920×1069):
 * gradient maps with Figma's own scatter per frame, no pixelation.
 *
 * The client's videos of the studio panels (asked on 2026-12-02, Propósito's
 * later that day), made from the rendered panels and upscaled to 2560×1440
 * (Real-ESRGAN): already in the palette's colors, so the effect reads their
 * place on the ramp back from their color (`rampSource`) and adds its pixels
 * (scatter, motion) as it did on the images. The still is the video's first
 * frame.
 */
const studioVideo = (name: string) => ({
  src: asset(`/images/studio/${name}-video-poster.webp`),
  video: asset(`/videos/studio-${name}.mp4`),
  videoAv1: asset(`/videos/studio-${name}-av1.mp4`),
  rampSource: true,
  frame: COVER_FRAME,
  mobileFrame: COVER_FRAME,
});

/** Propósito: the serpent mapped #151515 → #0d0d0d (56.25%) → RED GRAW. */
export const STUDIO_PURPOSE_DITHER: DitherPreset = {
  ...studioVideo("purpose"),
  palette: [
    { token: "soot", position: 0 },
    { token: "night", position: 0.5625 },
    { token: "red-graw", position: 1 },
  ],
  pixelSize: 1,
  offset: -0.15,
  scatter: 0.187,
  mobileScatter: 0.053,
  quantize: "none",
};

/** Pilares: the crows mapped #151515 → RED GRAW (56.25%) → #1f1f1f. */
export const STUDIO_PILLARS_DITHER: DitherPreset = {
  ...studioVideo("pillars"),
  palette: [
    { token: "soot", position: 0 },
    { token: "red-graw", position: 0.5625 },
    { token: "pitch", position: 1 },
  ],
  pixelSize: 1,
  offset: -0.15,
  // Figma's scatter, but on the video it lit too many red specks on the
  // dark parts (asked on 2026-12-02): only a third of it may brighten a
  // cell, the dark specks on the red stay as strong.
  scatter: 0.382,
  scatterLift: 0.35,
  mobileScatter: 0.174,
  quantize: "none",
};

/** Fundamentos: the rider mapped #060606 → #2c2c2c → #999999, no offset. */
export const STUDIO_FOUNDATIONS_DITHER: DitherPreset = {
  ...studioVideo("foundations"),
  palette: [
    { token: "abyss", position: 0 },
    { token: "slate", position: 0.5 },
    { token: "stone", position: 1 },
  ],
  pixelSize: 1,
  scatter: 0.3,
  mobileScatter: 0.079,
  quantize: "none",
};

/**
 * Figma "Cases - all view" panel: the same texture at 14% over paper, masked
 * to the 1920×620 panel at the bottom of the 1080 frame.
 */
export const CASES_DRAWER_DITHER: DitherPreset = {
  ...STUDIO_DITHER,
  frame: { x: -0.0576, y: -1.6016, width: 1.1152, height: 5.2016 },
};

/**
 * Site 2.0 "Project Open" closing band (1920×1151 under the gallery; phones
 * 393×326.356): the studio texture at 14% over BLACK GRAW (the page stays
 * dark, as in the first version, at the user's request), behind the
 * credits and the cases track.
 */
export const PROJECT_END_DITHER: DitherPreset = {
  ...STUDIO_DITHER,
  frame: { x: -0.37323, y: -0.85491, width: 1.77958, height: 4.47116 },
  mobileFrame: { x: -0.39822, y: -0.61375, width: 1.84654, height: 3.34914 },
};

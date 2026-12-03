import { getImageProps } from "next/image";
import { COMING_SOON_IMAGE } from "@/constants/projects";
import { DURATION, EASE, gsap } from "@/lib/gsap";
import type { Project } from "@/types/project";
import { designUnit } from "@/utils/design-unit";
import { GALLERY_SIZES, galleryItems } from "@/utils/project-gallery";
import { DESKTOP_QUERY } from "@/constants/breakpoints";

/**
 * Site 2.0 "Project Open": the first gallery box, 1763 wide at (79, 705) of
 * the 1920 frame; phones 14 from the sides (393 frame), under the name.
 */
const MOBILE_SIDE = 14;
const BOX = { left: 79, top: 705, width: 1763, height: 1017 } as const;
/** Phones: where the box roughly starts, as a share of the screen height. */
const MOBILE_TOP = 0.45;
/**
 * Longest wait for the first image once the project page is in, and for the
 * page itself (a slow connection), before the overlay lets go anyway (ms).
 * Letting go while the old page is still there would flash it back.
 */
const MAX_WAIT = 4000;
const MAX_ROUTE_WAIT = 15000;

type OpenCaseOptions = {
  /** The case image that was clicked: the overlay starts on its box. */
  source: HTMLElement;
  /** Image shown in it (the case collage, or none for {EM BREVE}). */
  sourceImage: string | null;
  project: Project;
  href: string;
  navigate: (href: string) => void;
};

/**
 * The image a case opens into: its first gallery box, or its hero; with the
 * `sizes` of that box on the page, so both pick the same copy of the file.
 */
function landing(project: Project) {
  const first = project.gallery ? galleryItems(project.gallery)[0] : null;
  const inRow = first !== null && "row" in first;
  const media = first === null ? null : "row" in first ? first.row[0] : first;
  const ratio = media ? media.height / media.width : BOX.height / BOX.width;
  const src = media?.src ?? project.hero?.src ?? COMING_SOON_IMAGE;
  const sizes = inRow
    ? GALLERY_SIZES.row
    : media
      ? GALLERY_SIZES.single
      : GALLERY_SIZES.soon;
  return { src, sizes, ratio, blurred: !media?.src && !project.hero };
}

/** Where that box sits once the page opens at its top. */
function landingBox(ratio: number) {
  if (window.matchMedia(DESKTOP_QUERY).matches) {
    const unit = designUnit();
    const width = BOX.width * unit;
    return {
      top: BOX.top * unit,
      left: BOX.left * unit,
      width,
      height: width * ratio,
    };
  }
  const side = MOBILE_SIDE * designUnit();
  const width = window.innerWidth - side * 2;
  return {
    top: window.innerHeight * MOBILE_TOP,
    left: side,
    width,
    height: width * ratio,
  };
}

/**
 * An image of the overlay. With `sizes`, it takes the copy the page's own
 * `<img>` picks from the same srcset (one download for both).
 */
function layer(src: string, sizes: string | null, className: string) {
  const image = document.createElement("img");
  if (sizes) {
    const { props } = getImageProps({ src, sizes, alt: "", fill: true });
    if (props.srcSet) {
      image.sizes = props.sizes ?? sizes;
      image.srcset = props.srcSet;
    }
    image.src = props.src;
  } else image.src = src;
  image.alt = "";
  image.decoding = "async";
  image.className = `absolute inset-0 size-full object-cover ${className}`;
  return image;
}

/**
 * The overlay is the entrance of the box it lands on: the box's own one (in
 * CSS, as the page paints) would otherwise still be playing underneath when
 * the overlay lets go, showing the image a second time. Jumps it to its end,
 * on the box and on the wrappers up to its section.
 */
function skipEntrance(box: HTMLElement) {
  const section = box.closest("section");
  const animations = box.getAnimations({ subtree: true });
  for (
    let element = box.parentElement;
    element && element !== section;
    element = element.parentElement
  )
    animations.push(...element.getAnimations());
  for (const animation of animations) {
    const end = animation.effect?.getComputedTiming().endTime;
    if (typeof end === "number" && Number.isFinite(end)) animation.finish();
  }
}

/** Resolves with the page's first box once its image is in (or after a while). */
function projectPageReady(slug: string) {
  return new Promise<HTMLElement | null>((resolve) => {
    const started = performance.now();
    let arrived = 0;
    const check = () => {
      const now = performance.now();
      const box = document.querySelector<HTMLElement>("[data-project-hero]");
      const image = box?.querySelector("img");
      const here = window.location.pathname.includes(`/cases/${slug}`);
      if (here && box && !arrived) {
        arrived = now;
        skipEntrance(box);
      }
      if (here && box && (!image || image.complete)) {
        resolve(box);
        return;
      }
      const waited = arrived ? now - arrived > MAX_WAIT : false;
      if (waited || now - started > MAX_ROUTE_WAIT) {
        resolve(here ? box : null);
        return;
      }
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
}

/**
 * Opens a case: its image leaves the collage and grows into the first box of
 * the project page while the stage fades to the page's dark and that box's
 * image comes through; the page changes underneath, the image settles on the
 * box where it really is, and the overlay lets go.
 */
export function openCaseTransition({
  source,
  sourceImage,
  project,
  href,
  navigate,
}: OpenCaseOptions) {
  const from = source.getBoundingClientRect();

  // Under the header (z-40), over everything else.
  const overlay = document.createElement("div");
  overlay.setAttribute("aria-hidden", "true");
  overlay.className = "pointer-events-auto fixed inset-0 z-30";
  const backdrop = document.createElement("div");
  backdrop.className = "absolute inset-0 bg-black-graw opacity-0";
  const frame = document.createElement("div");
  frame.className = "absolute overflow-hidden bg-coal";
  const target = landing(project);
  const hero = layer(
    target.src,
    target.sizes,
    target.blurred ? "blur-soon" : "",
  );
  hero.style.opacity = "0";
  // The clicked image as already loaded, not the original file again.
  const shown = source.querySelector("img")?.currentSrc;
  if (sourceImage) frame.append(layer(shown || sourceImage, null, ""));
  frame.append(hero);
  overlay.append(backdrop, frame);
  document.body.append(overlay);

  gsap
    .timeline({ defaults: { ease: EASE.inOut } })
    .to(backdrop, { opacity: 1, duration: 0.6, ease: EASE.out }, 0)
    .fromTo(
      frame,
      {
        top: from.top,
        left: from.left,
        width: from.width,
        height: from.height,
      },
      { ...landingBox(target.ratio), duration: DURATION.enterSlow },
      0,
    )
    .to(hero, { opacity: 1, duration: 0.7, ease: EASE.out }, 0.3)
    .call(() => navigate(href), undefined, DURATION.enterSlow);

  void projectPageReady(project.slug).then((box) => {
    // The page's image is zoomed and shifted by its parallax, which is still
    // gliding to the scroll: the overlay's image eases into that framing
    // and follows it, so the two match as the overlay fades.
    const image = box?.querySelector("img");
    const framing = { amount: 0 };
    const matchFraming = () => {
      if (!image) return;
      const transform = getComputedStyle(image).transform;
      const matrix = new DOMMatrixReadOnly(
        transform === "none" ? undefined : transform,
      );
      gsap.set(hero, {
        scale: 1 + (matrix.a - 1) * framing.amount,
        y: matrix.f * framing.amount,
      });
    };
    const followsImage =
      !target.blurred &&
      box &&
      image &&
      Math.abs(image.offsetWidth - box.offsetWidth) < 2;

    const timeline = gsap.timeline({ onComplete: () => overlay.remove() });
    if (box) {
      const rect = box.getBoundingClientRect();
      timeline.to(frame, {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        duration: 0.5,
        ease: EASE.out,
      });
      if (followsImage)
        timeline.to(
          framing,
          { amount: 1, duration: 0.5, ease: EASE.out, onUpdate: matchFraming },
          0,
        );
    }
    timeline.to(overlay, {
      opacity: 0,
      duration: 0.6,
      ease: EASE.out,
      onUpdate: followsImage ? matchFraming : undefined,
    });
  });
}

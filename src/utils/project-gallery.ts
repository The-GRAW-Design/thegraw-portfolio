import type { ProjectGallery, ProjectMedia, ProjectRow } from "@/types/project";

/** A case's gallery boxes in page order: one per row, or side by side. */
export function galleryItems(
  gallery: ProjectGallery,
): readonly (ProjectMedia | ProjectRow)[] {
  return [
    ...gallery.lead,
    gallery.split,
    ...gallery.middle.flatMap(
      (group): readonly (ProjectMedia | ProjectRow)[] =>
        "row" in group ? [group] : group,
    ),
    ...gallery.closing,
    gallery.final,
  ];
}

/** The first box of the gallery (the first of a row). */
export function firstGalleryMedia(gallery: ProjectGallery): ProjectMedia {
  const first = galleryItems(gallery)[0];
  return "row" in first ? first.row[0] : first;
}

/** The image files a box shows: its picture, or its logo's layers. */
export function mediaSources(media: ProjectMedia): readonly string[] {
  return media.src !== undefined
    ? [media.src]
    : media.logo.layers.map((layer) => layer.src);
}

/** Every image file of the gallery, in page order. */
export function galleryImageSources(gallery: ProjectGallery): string[] {
  return galleryItems(gallery).flatMap((item) =>
    "row" in item ? item.row.flatMap(mediaSources) : mediaSources(item),
  );
}

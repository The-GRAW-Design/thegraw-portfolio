import { WHATSAPP_HREF } from "@/constants/studio";
import { asset } from "@/utils/asset";

/** A menu thumbnail as a short looping video, over its first frame. */
const menuVideo = (name: string) => ({
  src: asset(`/videos/menu/${name}.mp4`),
  poster: asset(`/images/menu/${name}-video-poster.webp`),
});

type NavLink = {
  label: string;
  href: string;
  /** The thumbnail's picture, shown when the link has no video. */
  visual: string;
  video?: ReturnType<typeof menuVideo>;
};

/**
 * Each link carries the thumbnail the menu opens beside it: a looping video
 * the client sent (asked on 2026-12-02: the hero's for "Início", then the
 * studio's pillars, foundations and purpose videos), over its picture.
 */
export const NAV_LINKS: readonly NavLink[] = [
  {
    label: "Início",
    href: "/",
    visual: asset("/images/menu/home.webp"),
    video: menuVideo("home"),
  },
  // The cases showcase now lives only on the home: "Projetos" lists them all.
  {
    label: "Projetos",
    href: "/cases/all",
    visual: asset("/images/menu/cases.webp"),
    video: menuVideo("cases"),
  },
  {
    label: "Estúdio",
    href: "/studio",
    visual: asset("/images/menu/studio.webp"),
    video: menuVideo("studio"),
  },
  {
    label: "Serviços",
    href: "/services",
    visual: asset("/images/menu/services.webp"),
    video: menuVideo("services"),
  },
];

export const FOOTER_LINKS = [
  { label: "Work", href: "/cases/all" },
  { label: "Studio", href: "/studio" },
] as const;

/** Site 2.0 footer links (desktop). */
export const FOOTER_LINKS_PT = [
  { label: "Projetos", href: "/cases/all" },
  { label: "Estúdio", href: "/studio" },
] as const;

/** "contato" (header on desktop, menu on phones): the studio's WhatsApp. */
export const CONTACT_LINK = {
  label: "contato",
  href: WHATSAPP_HREF,
} as const;

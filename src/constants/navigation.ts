import { WHATSAPP_HREF } from "@/constants/studio";
import { asset } from "@/utils/asset";

/** Each link carries the thumbnail the menu opens beside it. */
export const NAV_LINKS = [
  { label: "Início", href: "/", visual: asset("/images/menu/home.webp") },
  // The cases showcase now lives only on the home: "Projetos" lists them all.
  {
    label: "Projetos",
    href: "/cases/all",
    visual: asset("/images/menu/cases.webp"),
  },
  {
    label: "Estúdio",
    href: "/studio",
    visual: asset("/images/menu/studio.webp"),
  },
  {
    label: "Serviços",
    href: "/services",
    visual: asset("/images/menu/services.webp"),
  },
] as const;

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

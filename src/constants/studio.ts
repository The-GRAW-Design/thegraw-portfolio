export const STUDIO_INFO = {
  founder: "André Gonçalves",
  developer: "Erik Elias",
  tagline: [
    "São Paulo Design &",
    "Digital Product Studio founded by Visual Director André Gonçalves",
  ],
  pitch: "a design for bussinnes company",
  code: "281118",
  since: "©2026",
  instagram: "@thegrawdesign",
  email: "thegrawdesign@gmail.com",
  phone: ["+(55)", "9-98", "42", "98", "59"],
  /**
   * The studio's WhatsApp in full (country, area code 16, number), given by
   * the client; the footer keeps the Figma number above.
   */
  whatsapp: "5516993138263",
} as const;

/**
 * Every "contato" and "Solicite sua proposta" opens the studio's WhatsApp,
 * and so does the number in the footers.
 */
export const WHATSAPP_HREF = `https://wa.me/${STUDIO_INFO.whatsapp}`;

/** The footers' @: the studio's Instagram profile. */
export const INSTAGRAM_HREF = `https://www.instagram.com/${STUDIO_INFO.instagram.slice(1)}/`;

/** Site 2.0 footer (Figma home "Footer"), in Portuguese. */
export const STUDIO_INFO_PT = {
  about:
    "Estúdio de design e produtos digitais em São Paulo, fundado pelo diretor visual André Gonçalves",
  pitch: "uma empresa de design para negócios",
  founder: `por ${STUDIO_INFO.founder}`,
  developer: `desenvolvimento por ${STUDIO_INFO.developer}`,
  /** Phones show the number on one line, grouped like this. */
  phoneInline: "+(55) 9-9842 9859",
} as const;

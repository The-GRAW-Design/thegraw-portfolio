import Image from "next/image";
import { TransitionLink } from "@/features/page-transition";
import { ScrollReveal } from "@/components/ui/react-bits/scroll-reveal";
import { Reveal } from "@/components/ui/reveal";
import { ShuffleText } from "@/components/ui/shuffle-text";
import { UnderReveal } from "@/components/ui/under-reveal";
import { FOOTER_DARK_DITHER, FOOTER_DITHER } from "@/constants/dither";
import { FOOTER_LINKS } from "@/constants/navigation";
import {
  INSTAGRAM_HREF,
  STUDIO_INFO,
  STUDIO_INFO_PT,
  WHATSAPP_HREF,
} from "@/constants/studio";
import { DitherImage } from "@/features/dither-image";
import { asset } from "@/utils/asset";
import { cn } from "@/utils/cn";

const LINK_POSITION = ["lg:left-886", "lg:left-1522"] as const;

/** The contact links: a line draws in under them on hover or focus. */
const UNDERLINE =
  "relative after:absolute after:inset-x-0 after:-bottom-4 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-500 after:ease-expo hover:after:scale-x-100 focus-visible:after:scale-x-100 motion-reduce:after:transition-none";

/** Out of the site (Instagram, WhatsApp): a new tab, the site stays open. */
const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

type FooterProps = {
  /** `dark`: the shorter black footer of the Figma "all projects" page. */
  tone?: "red" | "dark";
};

/**
 * The first site's footer, kept on the pages not redesigned for 2.0 yet.
 * Figma "Footer" (937px): dithered figure behind the studio details, which
 * are kept together at its bottom. It slides out from under the section
 * above, like the project under the hero.
 */
export function LegacyFooter({ tone = "red" }: FooterProps) {
  const [emailUser, emailDomain] = STUDIO_INFO.email.split("@");

  return (
    <footer
      data-header-theme="light"
      className={cn(
        "relative overflow-hidden text-white-graw",
        tone === "red" ? "bg-red-graw lg:h-937" : "bg-black-graw lg:h-608",
      )}
    >
      <UnderReveal className="lg:absolute lg:inset-0">
        <DitherImage
          {...(tone === "red" ? FOOTER_DITHER : FOOTER_DARK_DITHER)}
          animation="scroll"
        />
        {/* The details sit together at the bottom (the Figma 608px block),
            so they come out from under the page above all at once. */}
        <Reveal
          stagger={0.05}
          blur={6}
          className={cn(
            "relative flex flex-col gap-48 px-16 pt-96 pb-64 lg:absolute lg:inset-x-0 lg:block lg:h-608 lg:p-0",
            tone === "red" ? "lg:bottom-29" : "lg:bottom-0",
          )}
        >
          <Image
            data-reveal
            src={asset("/icons/logo-the-graw-wordmark.svg")}
            alt="The Graw"
            width={174}
            height={31}
            className="h-auto w-140 lg:absolute lg:top-24 lg:left-134 lg:w-174"
          />

          <nav aria-label="Rodapé" className="flex gap-48 lg:contents">
            {FOOTER_LINKS.map((link, index) => (
              <TransitionLink
                key={link.href}
                data-reveal
                href={link.href}
                className={`group text-nav lg:absolute lg:top-10 ${LINK_POSITION[index]}`}
              >
                <ShuffleText>{link.label}</ShuffleText>
              </TransitionLink>
            ))}
          </nav>

          {/* The words light up as the footer comes out (React Bits
              ScrollReveal); the line break is the Figma one. */}
          <ScrollReveal
            tag="p"
            containerClassName="max-w-552 text-nav leading-[1.03] lg:absolute lg:top-157 lg:left-886 lg:w-552"
            textClassName="whitespace-pre-line"
            baseOpacity={0.15}
            blurStrength={5}
            stagger={0.04}
          >
            {`${STUDIO_INFO.tagline[0]}\n${STUDIO_INFO.tagline[1]}`}
          </ScrollReveal>

          <div className="grid grid-cols-2 gap-x-24 gap-y-32 text-small lg:contents">
            {/* Figma "by André Gonçalves", with the site's dev credit under it. */}
            <p
              data-reveal
              className="leading-[1.2] lg:absolute lg:top-413 lg:left-886"
            >
              by {STUDIO_INFO.founder}
              <br />
              development by {STUDIO_INFO.developer}
            </p>
            <p
              data-reveal
              className="leading-[1.2] lg:absolute lg:top-413 lg:left-1522"
            >
              {STUDIO_INFO.code}
            </p>
            <p
              data-reveal
              className="lg:absolute lg:top-500 lg:left-138 lg:w-130"
            >
              {STUDIO_INFO.since}
            </p>
            <a
              data-reveal
              href={INSTAGRAM_HREF}
              {...NEW_TAB}
              className={cn(
                "justify-self-start lg:absolute lg:top-500 lg:left-591",
                UNDERLINE,
              )}
            >
              {STUDIO_INFO.instagram}
            </a>
            <p
              data-reveal
              className="lg:absolute lg:top-500 lg:left-886 lg:w-173"
            >
              {STUDIO_INFO.pitch}
            </p>
            <a
              data-reveal
              href={`mailto:${STUDIO_INFO.email}`}
              className={cn(
                "lg:absolute lg:top-500 lg:left-1522 lg:w-130",
                UNDERLINE,
              )}
            >
              {emailUser}
              <br />@{emailDomain}
            </a>
            {/* Figma stacks the number in a 57px column; phones keep it on
                one line. It opens the studio's WhatsApp. */}
            <a
              data-reveal
              href={WHATSAPP_HREF}
              {...NEW_TAB}
              aria-label={`WhatsApp ${STUDIO_INFO_PT.phoneInline}`}
              className={cn(
                "justify-self-start lg:absolute lg:top-446 lg:left-1762 lg:w-57",
                UNDERLINE,
              )}
            >
              {STUDIO_INFO.phone.map((part, index) => (
                <span key={index} className="lg:block">
                  {index > 0 && " "}
                  {part}
                </span>
              ))}
            </a>
          </div>
        </Reveal>
      </UnderReveal>
    </footer>
  );
}

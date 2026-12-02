import type { Metadata } from "next";
import { DotCursor } from "@/components/layout/dot-cursor";
import { Header } from "@/components/layout/header";
import { RotateNotice } from "@/components/layout/rotate-notice";
import { SkipLink } from "@/components/layout/skip-link";
import { SITE_CONFIG } from "@/constants/site";
import { PageTransition } from "@/features/page-transition";
import { googleSansFlex, pirataOne, seagram, sfPro } from "@/lib/fonts";
import { SmoothScrollProvider } from "@/lib/smooth-scroll-provider";
import { asset } from "@/utils/asset";
import "lenis/dist/lenis.css";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: {
    default: SITE_CONFIG.name,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.description,
  // Figma "Frame 35071": THE GRAW DESIGN with the sword on RED GRAW, with an
  // ICO for the small sizes.
  icons: {
    icon: [
      { url: asset("/favicon.png"), type: "image/png", sizes: "192x192" },
      { url: asset("/favicon.ico"), sizes: "16x16 32x32 48x48" },
    ],
    apple: asset("/apple-touch-icon.png"),
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // No scrollbar anywhere on the site (asked on 2026-12-02): the page and
    // every inner strip still scroll, by wheel, touch and keys.
    <html
      lang={SITE_CONFIG.locale}
      className={`${sfPro.variable} ${seagram.variable} ${pirataOne.variable} ${googleSansFlex.variable} [scrollbar-width:none] **:[scrollbar-width:none] [&_*::-webkit-scrollbar]:hidden [&::-webkit-scrollbar]:hidden`}
    >
      {/* While the dot cursor is on, the system one is hidden everywhere. */}
      <body className="overflow-x-clip bg-white-graw font-sans text-black-graw antialiased in-data-dot-cursor:cursor-none in-data-dot-cursor:**:cursor-none">
        <SmoothScrollProvider>
          <SkipLink />
          <Header />
          {children}
          <PageTransition />
        </SmoothScrollProvider>
        <RotateNotice />
        <DotCursor />
      </body>
    </html>
  );
}

import Image from "next/image";
import type { HeaderTone } from "@/components/layout/header-tones";
import { asset } from "@/utils/asset";

const LOGO = {
  light: asset("/icons/logo-the-graw-light.svg"),
  dark: asset("/icons/logo-the-graw-dark.svg"),
} as const;

/**
 * Header logo (HOTBAR): wordmark plus the "DESIGN" tag, in one tone (the
 * header stacks both, see `HeaderTones`).
 */
export function HeaderLogo({ tone }: { tone: HeaderTone }) {
  return (
    <span className="relative block h-42.5 w-70.5 lg:h-54 lg:w-89.5">
      <Image
        src={LOGO[tone]}
        alt=""
        width={88}
        height={55}
        priority
        className="absolute top-[-0.52%] left-[-0.31%] h-[101.04%] w-[98.29%] max-w-none"
      />
      <span className="absolute top-[12.46%] left-[67.59%] flex h-[20.37%] w-[32.41%] items-center justify-center text-micro whitespace-nowrap">
        DESIGN
      </span>
    </span>
  );
}

import { LogoLayers } from "@/components/ui/logo-layers";
import { ParallaxImage } from "@/components/ui/parallax-image";
import { Reveal } from "@/components/ui/reveal";
import type { ProjectLogo, ProjectMedia } from "@/types/project";
import { cn } from "@/utils/cn";

type GalleryImageProps = {
  media: ProjectMedia;
  sizes?: string;
  /** Classes of the frame around the box (its Figma padding). */
  className?: string;
  /**
   * The first box of the page: its image loads first, and it enters as the
   * page paints instead of once the scripts run.
   */
  priority?: boolean;
  /**
   * The next box, also on the first screen in the mobile layout: there it
   * loads right away and enters as the page paints (on scroll elsewhere).
   */
  onPhoneScreen?: boolean;
};

/** A logo centered on its panel, drawn from its Figma layers. */
function LogoPanel({
  logo,
  box,
  priority,
}: {
  logo: ProjectLogo;
  box: ProjectMedia;
  priority: boolean;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center",
        logo.panelClassName,
      )}
    >
      <LogoLayers
        logo={logo}
        priority={priority}
        style={{ width: `${(logo.width / box.width) * 100}%` }}
      />
    </div>
  );
}

/**
 * Project gallery box: an image that settles from a zoom as it is unveiled
 * and drifts against the scroll, or a logo panel.
 */
export function GalleryImage({
  media,
  sizes = "(min-width: 1024px) 80vw, 100vw",
  className,
  priority = false,
  onPhoneScreen = false,
}: GalleryImageProps) {
  return (
    <Reveal
      wipe="up"
      onPaint={priority || (onPhoneScreen && "phone")}
      className={cn("p-10 lg:p-11", className, media.flush && "lg:pr-0")}
    >
      <div
        className="relative w-full overflow-hidden bg-coal"
        style={{ aspectRatio: `${media.width} / ${media.height}` }}
      >
        {media.logo ? (
          <LogoPanel logo={media.logo} box={media} priority={priority} />
        ) : (
          <ParallaxImage
            src={media.src}
            alt=""
            sizes={sizes}
            priority={priority}
            eager={onPhoneScreen}
            settle={
              priority ? "paint" : onPhoneScreen ? "paint-on-phone" : "scroll"
            }
          />
        )}
      </div>
    </Reveal>
  );
}

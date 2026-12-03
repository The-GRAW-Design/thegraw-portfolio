import { TransitionLink } from "@/features/page-transition";
import { ComingSoon } from "@/components/ui/coming-soon";
import { ParallaxImage } from "@/components/ui/parallax-image";
import { TiltedCard } from "@/components/ui/react-bits/tilted-card";
import { Reveal } from "@/components/ui/reveal";
import { ALL_PROJECTS_ORDER, CASES_PAGE } from "@/constants/cases";
import { findProject, getProjectHref } from "@/constants/projects";

const GRID = ALL_PROJECTS_ORDER.map((slug) => findProject(slug)).filter(
  (project) => project !== undefined,
);

/**
 * Figma "all projects": two columns of 884.5×983 covers on BLACK GRAW. On
 * hover each cover tilts toward the cursor and lifts, with the project's name
 * riding along with the cursor on RED GRAW, in Pirata One (Figma 3556:659)
 * (React Bits TiltedCard, chosen by the user on 2026-11-29). Behind each
 * cover sits a RED GRAW plate of its size, still where the cover rests, out
 * of sight until the tilt uncovers it past the edges that sink (asked on
 * 2026-12-02); the cover no longer grows on hover, which would keep the
 * plate covered. Perspective and tilt are set for these large covers: the
 * React Bits demo card is 300px wide (800px perspective, 12°).
 */
export function AllProjectsSection() {
  return (
    <section
      data-header-theme="light"
      className="bg-black-graw px-16 pt-112 pb-96 lg:px-0 lg:pt-231 lg:pb-148"
    >
      <h1 className="sr-only">{CASES_PAGE.allTitle}</h1>
      <ul className="grid gap-16 lg:mx-auto lg:w-1798 lg:grid-cols-2 lg:gap-29">
        {GRID.map((project, index) => (
          <li key={project.slug}>
            {/* The right column follows the left one; the first row enters
                as the page paints. */}
            <Reveal
              wipe="up"
              delay={index % 2 ? 0.12 : 0}
              onPaint={index < 2}
            >
              <TransitionLink
                href={getProjectHref(project)}
                className="relative block aspect-[884.5/983]"
              >
                <TiltedCard
                  caption={project.name}
                  perspective="calc(var(--spacing) * 2400)"
                  rotateAmplitude={10}
                  scaleOnHover={1}
                  plateClassName="bg-red-graw"
                  className="absolute inset-0"
                >
                  <div className="absolute inset-0 bg-coal">
                    {project.cover ? (
                      <ParallaxImage
                        src={project.cover}
                        alt=""
                        sizes="(min-width: 1024px) 47vw, 100vw"
                        priority={index < 2}
                        amount={4}
                        settle={index < 2 ? "paint" : "scroll"}
                      />
                    ) : (
                      <ComingSoon sizes="(min-width: 1024px) 47vw, 100vw" />
                    )}
                  </div>
                </TiltedCard>
                <span className="sr-only">{project.name}</span>
              </TransitionLink>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

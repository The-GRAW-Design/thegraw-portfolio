import { TransitionLink } from "@/features/page-transition";
import { ComingSoon } from "@/components/ui/coming-soon";
import { ParallaxImage } from "@/components/ui/parallax-image";
import { Reveal } from "@/components/ui/reveal";
import { ALL_PROJECTS_ORDER, CASES_PAGE } from "@/constants/cases";
import { findProject, getProjectHref } from "@/constants/projects";

const GRID = ALL_PROJECTS_ORDER.map((slug) => findProject(slug)).filter(
  (project) => project !== undefined,
);

/**
 * Figma "all projects": two columns of 884.5×983 covers on BLACK GRAW. On
 * hover (or keyboard focus) a cover draws back into a frame of the page's
 * black while its image pushes in, and the other covers dim, leaving the one
 * under the cursor in focus.
 */
export function AllProjectsSection() {
  return (
    <section
      data-header-theme="light"
      className="bg-black-graw px-16 pt-112 pb-96 lg:px-0 lg:pt-231 lg:pb-148"
    >
      <h1 className="sr-only">{CASES_PAGE.allTitle}</h1>
      <ul className="group/grid grid gap-16 lg:mx-auto lg:w-1798 lg:grid-cols-2 lg:gap-29">
        {GRID.map((project, index) => (
          // The others dim while one is hovered (with a mouse) or focused.
          <li
            key={project.slug}
            className="transition-opacity duration-500 ease-power3 group-has-[a:focus-visible]/grid:opacity-40 has-[a:focus-visible]:opacity-100 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-has-[a:hover]/grid:opacity-40 [@media(hover:hover)_and_(pointer:fine)]:has-[a:hover]:opacity-100"
          >
            {/* The right column follows the left one. */}
            <Reveal wipe="up" delay={index % 2 ? 0.12 : 0}>
              <TransitionLink
                href={getProjectHref(project)}
                className="group relative block aspect-[884.5/983]"
              >
                {/* The frame: the cover's edges close in by 24. */}
                <div className="absolute inset-0 overflow-hidden bg-coal transition-[clip-path] duration-800 ease-expo [clip-path:inset(0px)] group-hover:[clip-path:inset(calc(var(--spacing)*24))] group-focus-visible:[clip-path:inset(calc(var(--spacing)*24))] motion-reduce:transition-none">
                  {project.cover ? (
                    <ParallaxImage
                      src={project.cover}
                      alt=""
                      sizes="(min-width: 1024px) 47vw, 100vw"
                      priority={index < 2}
                      amount={4}
                      settle="scroll"
                      imageClassName="transition-[scale] duration-800 ease-expo group-hover:scale-[1.1] group-focus-visible:scale-[1.1] motion-reduce:transition-none"
                    />
                  ) : (
                    <ComingSoon
                      sizes="(min-width: 1024px) 47vw, 100vw"
                      className="transition-[scale] duration-800 ease-expo group-hover:scale-[1.06] group-focus-visible:scale-[1.06] motion-reduce:transition-none"
                    />
                  )}
                </div>
                <span className="sr-only">{project.name}</span>
              </TransitionLink>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

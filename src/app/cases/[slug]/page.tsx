import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/footer";
import { ProjectDetailSection } from "@/components/sections/project-detail-section";
import { ProjectMoreSection } from "@/components/sections/project-more-section";
import { findProject, PROJECTS } from "@/constants/projects";

export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/cases/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = findProject(slug);
  return { title: project?.name };
}

export default async function ProjectPage({
  params,
}: PageProps<"/cases/[slug]">) {
  const { slug } = await params;
  const project = findProject(slug);
  if (!project) notFound();

  return (
    <>
      {/* flow-root: the closing band's margin stays on the dark page instead
          of showing the light body under it (phones). */}
      <main id="conteudo" className="flow-root bg-black-graw">
        <ProjectDetailSection project={project} />
        <ProjectMoreSection project={project} />
      </main>
      <Footer />
    </>
  );
}

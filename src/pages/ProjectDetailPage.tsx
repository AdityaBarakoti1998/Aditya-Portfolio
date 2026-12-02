import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Code2,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Server,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { GitHubIcon } from '../components/BrandIcons';
import { ArchitectureDiagram } from '../components/ArchitectureDiagram';
import { NotFoundPage } from './NotFoundPage';
import { usePortfolio } from '../context/portfolioStore';
import type { EditTarget } from '../components/AdminEditModal';

interface ProjectDetailPageProps {
  onEdit?: (target: EditTarget) => void;
}

export function ProjectDetailPage({ onEdit }: ProjectDetailPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const { projects, isAdmin } = usePortfolio();
  const project = slug ? projects.find((p) => p.slug === slug) : undefined;
  const [artifactSelection, setArtifactSelection] = useState<{
    slug: string;
    idx: number;
  }>({
    slug: slug ?? '',
    idx: 0,
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    if (project) {
      document.title = `${project.title} — Case Study | Aditya Barakoti`;
    }
  }, [project]);

  if (!project) {
    return <NotFoundPage />;
  }

  const activeArtifactIdx =
    artifactSelection.slug === project.slug &&
    artifactSelection.idx < project.codeArtifacts.length
      ? artifactSelection.idx
      : 0;

  const currentIndex = projects.findIndex((p) => p.slug === project.slug);
  const prevProject = currentIndex > 0 ? projects[currentIndex - 1] : null;
  const nextProject =
    currentIndex < projects.length - 1 ? projects[currentIndex + 1] : null;

  const isBackend = project.domain === 'backend';
  const activeArtifact = project.codeArtifacts[activeArtifactIdx];
  const allScreenshotsUploaded =
    project.screenshots.length > 0 &&
    project.screenshots.every((s) => Boolean(s.imageUrl));

  return (
    <main className="py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Breadcrumb + Admin Edit */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/#projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to All Projects
          </Link>

          {isAdmin && onEdit && (
            <button
              type="button"
              onClick={() => onEdit({ section: 'project', slug: project.slug })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3.5 py-1.5 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Project &amp; Thumbnails
            </button>
          )}
        </div>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mt-6 border-b border-white/[0.08] pb-8"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                isBackend
                  ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              }`}
            >
              {isBackend ? (
                <Server className="h-3.5 w-3.5" />
              ) : (
                <BarChart3 className="h-3.5 w-3.5" />
              )}
              {project.categoryGroup} · {project.categoryBadge}
            </span>
            <span className="rounded-full border border-white/10 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-300">
              {project.roleSummary}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {project.title}
          </h1>
          <p className="mt-2 text-base font-medium text-indigo-300 sm:text-lg">
            {project.subtitle}
          </p>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            {project.shortDescription}
          </p>

          {/* Optional Uploaded Project Thumbnail */}
          {project.thumbnailUrl && (
            <div className="mt-6 aspect-video overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0d]">
              <img
                src={project.thumbnailUrl}
                alt={`${project.title} cover thumbnail`}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          {/* Action Links */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white"
              >
                <GitHubIcon className="h-4 w-4" />
                View Repository
              </a>
            )}
            {project.githubSecondaryUrl && (
              <a
                href={project.githubSecondaryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25"
              >
                <GitHubIcon className="h-4 w-4" />
                {project.githubSecondaryLabel ?? 'Companion Repository'}
              </a>
            )}
            {project.liveDemoUrl && (
              <a
                href={project.liveDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-4 py-2 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-500/20"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Live Demo
              </a>
            )}
          </div>

          {(project.githubPlaceholderNote || project.liveDemoNote) && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="space-y-1">
                {project.githubPlaceholderNote && <p>{project.githubPlaceholderNote}</p>}
                {project.liveDemoNote && <p className="text-zinc-300">{project.liveDemoNote}</p>}
              </div>
            </div>
          )}

          {/* Key Metrics Strip */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {project.metricsSummary.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-white/[0.08] bg-[#111115] p-3.5"
              >
                <p className="font-mono text-[11px] text-zinc-500">{item.label}</p>
                <p className="mt-1 text-xs font-semibold text-zinc-100 sm:text-sm">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Problem & Solution */}
        <section className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-6">
            <h2 className="font-mono text-xs uppercase tracking-wider text-rose-300">
              Problem Statement
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              {project.problemStatement}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-6">
            <h2 className="font-mono text-xs uppercase tracking-wider text-emerald-300">
              Engineered Solution
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              {project.solution}
            </p>
          </div>
        </section>

        {/* Architecture Flow */}
        <section className="mt-10">
          <ArchitectureDiagram
            title={project.architectureTitle}
            subtitle={project.architectureSubtitle}
            nodes={project.architectureNodes}
          />
        </section>

        {/* Tech Stack */}
        <section className="mt-10 rounded-2xl border border-white/[0.08] bg-[#111115] p-6">
          <h2 className="text-base font-semibold text-zinc-100">Technology Stack</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-lg border border-white/10 bg-[#0a0a0d] px-3 py-1 font-mono text-xs text-zinc-200"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        {/* Contributions & Key Implementation Details */}
        <section className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-6">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-indigo-400" />
              <h2 className="text-base font-semibold text-zinc-100">
                My Technical Contributions
              </h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-300">
              {project.contributions.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-6">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-emerald-400" />
              <h2 className="text-base font-semibold text-zinc-100">
                Key Implementation Details
              </h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-300">
              {project.implementationDetails.map((detail) => (
                <li key={detail} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Code / SQL / DAX Evidence Tabs */}
        {project.codeArtifacts.length > 0 && (
          <section className="mt-10 rounded-2xl border border-white/[0.08] bg-[#101014] p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-indigo-300">
                  Source Inspection Highlights
                </p>
                <h2 className="mt-1 text-base font-semibold text-zinc-100">
                  Verified Code &amp; Query Snippets
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {project.codeArtifacts.map((artifact, idx) => (
                  <button
                    key={artifact.title}
                    type="button"
                    onClick={() =>
                      setArtifactSelection({ slug: project.slug, idx })
                    }
                    className={`rounded-lg px-3 py-1.5 font-mono text-xs transition-colors ${
                      idx === activeArtifactIdx
                        ? 'bg-zinc-100 font-semibold text-zinc-950'
                        : 'border border-white/10 bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {artifact.language.toUpperCase()} #{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {activeArtifact && (
              <div className="mt-4">
                <p className="text-sm font-medium text-zinc-200">
                  {activeArtifact.title}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  {activeArtifact.description}
                </p>
                <pre className="mt-3 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#070709] p-4 font-mono text-xs leading-relaxed text-zinc-200">
                  <code>{activeArtifact.snippet}</code>
                </pre>
              </div>
            )}
          </section>
        )}

        {/* Challenges & Solutions */}
        <section className="mt-10">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-300" />
            <h2 className="text-lg font-semibold text-zinc-100">
              Engineering Challenges &amp; Solutions
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4">
            {project.challenges.map((item) => (
              <div
                key={item.challenge}
                className="grid grid-cols-1 gap-4 rounded-2xl border border-white/[0.08] bg-[#111115] p-5 md:grid-cols-2"
              >
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-amber-300">
                    Challenge
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                    {item.challenge}
                  </p>
                </div>
                <div className="border-t border-white/[0.06] pt-3 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-300">
                    Solution
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                    {item.solution}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Screenshots Section */}
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-zinc-300" />
              <h2 className="text-lg font-semibold text-zinc-100">
                Project Screenshots
              </h2>
            </div>
            {!allScreenshotsUploaded && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] text-amber-300">
                Placeholder Slots — Supply Real Captures
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            {project.screenshots.map((shot) => (
              <div
                key={shot.title}
                className={`flex flex-col justify-between rounded-2xl p-5 ${
                  shot.imageUrl
                    ? 'border border-white/[0.08] bg-[#111115]'
                    : 'border border-dashed border-white/15 bg-[#0d0d11]'
                }`}
              >
                {shot.imageUrl ? (
                  <>
                    <div className="aspect-video overflow-hidden rounded-xl border border-white/[0.08] bg-[#09090b]">
                      <img
                        src={shot.imageUrl}
                        alt={shot.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-3">
                      <p className="text-sm font-semibold text-zinc-100">
                        {shot.title}
                      </p>
                      <p className="mt-1 text-xs text-zinc-400">{shot.caption}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex aspect-video flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-[#09090b] p-4 text-center">
                      <ImageIcon className="h-8 w-8 text-zinc-600" />
                      <p className="mt-2.5 text-xs font-medium text-zinc-300">
                        {shot.title}
                      </p>
                      <p className="mt-1 max-w-xs text-[11px] text-zinc-500">
                        {shot.caption}
                      </p>
                    </div>
                    <p className="mt-3 font-mono text-[11px] text-zinc-500">
                      Target path: {shot.suggestedPath}
                    </p>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Previous / Next Navigation */}
        <nav
          aria-label="Project Case Study Navigation"
          className="mt-14 flex flex-col gap-3 border-t border-white/[0.08] pt-8 sm:flex-row sm:items-center sm:justify-between"
        >
          {prevProject ? (
            <Link
              to={`/projects/${prevProject.slug}`}
              className="group flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#111115] px-4 py-3 transition-colors hover:border-white/20"
            >
              <ArrowLeft className="h-4 w-4 text-zinc-400 transition-transform group-hover:-translate-x-0.5" />
              <div>
                <p className="font-mono text-[10px] uppercase text-zinc-500">
                  Previous Project
                </p>
                <p className="text-sm font-semibold text-zinc-100">
                  {prevProject.title}
                </p>
              </div>
            </Link>
          ) : (
            <div />
          )}

          {nextProject && (
            <Link
              to={`/projects/${nextProject.slug}`}
              className="group flex items-center justify-end gap-3 rounded-xl border border-white/[0.08] bg-[#111115] px-4 py-3 text-right transition-colors hover:border-white/20"
            >
              <div>
                <p className="font-mono text-[10px] uppercase text-zinc-500">
                  Next Project
                </p>
                <p className="text-sm font-semibold text-zinc-100">
                  {nextProject.title}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </nav>
      </div>
    </main>
  );
}

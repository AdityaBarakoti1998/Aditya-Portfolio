import { Link } from 'react-router-dom';
import { ArrowUpRight, BarChart3, ExternalLink, Pencil, Server, Sparkles } from 'lucide-react';
import { GitHubIcon } from './BrandIcons';
import type { ProjectItem } from '../data/projects';

interface ProjectCardProps {
  project: ProjectItem;
  index: number;
  onEdit?: (slug: string) => void;
}

export function ProjectCard({ project, index, onEdit }: ProjectCardProps) {
  const isBackend = project.domain === 'backend';

  return (
    <article className="group relative flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-6 transition-all duration-200 hover:border-white/20 hover:bg-[#14141a]">
      <div>
        {/* Optional Project Thumbnail (16:9 aspect preserved) */}
        {project.thumbnailUrl && (
          <Link
            to={`/projects/${project.slug}`}
            className="mb-5 block aspect-video overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0a0d]"
          >
            <img
              src={project.thumbnailUrl}
              alt={`${project.title} project thumbnail`}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </Link>
        )}

        {/* Top Metadata Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
              isBackend
                ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            {isBackend ? (
              <Server className="h-3 w-3" />
            ) : (
              <BarChart3 className="h-3 w-3" />
            )}
            {project.categoryBadge}
          </span>

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(project.slug)}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
              >
                <Pencil className="h-2.5 w-2.5" />
                Edit
              </button>
            )}
            {project.featured && (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
                <Sparkles className="h-2.5 w-2.5 text-amber-300" />
                Featured
              </span>
            )}
            <span className="font-mono text-xs text-zinc-500">
              0{index + 1}
            </span>
          </div>
        </div>

        {/* Title & Subtitle */}
        <h3 className="mt-4 text-xl font-semibold tracking-tight text-zinc-100 transition-colors group-hover:text-white">
          <Link to={`/projects/${project.slug}`} className="focus:outline-none">
            {project.title}
          </Link>
        </h3>
        <p className="mt-1 text-xs font-medium text-zinc-400">
          {project.subtitle}
        </p>

        {/* Key Achievement Highlight Pill */}
        <div className="mt-4 rounded-lg border border-white/[0.07] bg-[#0a0a0d] px-3 py-2">
          <p className="font-mono text-xs text-zinc-200">
            <span
              className={`mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle ${
                isBackend ? 'bg-indigo-400' : 'bg-emerald-400'
              }`}
            />
            {project.highlightStat}
          </p>
        </div>

        {/* Summary */}
        <p className="mt-4 text-sm leading-relaxed text-zinc-400">
          {project.shortDescription}
        </p>

        {/* Role Note */}
        <p className="mt-3 text-xs text-zinc-500">
          <span className="font-medium text-zinc-300">Role:</span>{' '}
          {project.roleSummary}
        </p>

        {/* Tech Stack Tags */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.techStack.slice(0, 6).map((tech) => (
            <span
              key={tech}
              className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] text-zinc-300"
            >
              {tech}
            </span>
          ))}
          {project.techStack.length > 6 && (
            <span className="rounded-md border border-white/[0.05] px-2 py-0.5 font-mono text-[11px] text-zinc-500">
              +{project.techStack.length - 6} more
            </span>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
        <Link
          to={`/projects/${project.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-100 transition-colors hover:text-indigo-300"
        >
          Read Case Study
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>

        <div className="flex items-center gap-2">
          {project.githubUrl ? (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
            >
              <GitHubIcon className="h-3.5 w-3.5" />
              GitHub
            </a>
          ) : (
            <span
              title={project.githubPlaceholderNote}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-300"
            >
              Repo Pending
            </span>
          )}

          {project.liveDemoUrl && (
            <a
              href={project.liveDemoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-medium text-indigo-300 transition-colors hover:bg-indigo-500/20"
            >
              <ExternalLink className="h-3 w-3" />
              Live
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

import { Link } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { GitHubIcon, LinkedInIcon } from './BrandIcons';
import { usePortfolio } from '../context/portfolioStore';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  const { profile, projects, isAdmin } = usePortfolio();

  return (
    <footer className="no-print border-t border-white/[0.08] bg-[#070709] py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-sm font-semibold text-zinc-100">{profile.name}</p>
          <p className="mt-1 text-xs text-zinc-400">{profile.positioning}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          {projects.map((project) => (
            <Link
              key={project.slug}
              to={`/projects/${project.slug}`}
              className="hover:text-zinc-200"
            >
              {project.title}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={`mailto:${profile.contact.email}`}
            aria-label="Send email"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-400 transition-colors hover:text-white"
          >
            <Mail className="h-4 w-4" />
          </a>
          <a
            href={profile.contact.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-400 transition-colors hover:text-white"
          >
            <GitHubIcon className="h-4 w-4" />
          </a>
          <a
            href={profile.contact.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={
              profile.contact.linkedinIsPlaceholder
                ? profile.contact.linkedinPlaceholderLabel
                : 'LinkedIn Profile'
            }
            aria-label={
              profile.contact.linkedinIsPlaceholder
                ? 'LinkedIn (Placeholder)'
                : 'LinkedIn Profile'
            }
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-zinc-900 transition-colors ${
              profile.contact.linkedinIsPlaceholder
                ? 'border-amber-500/30 text-amber-300/80 hover:text-amber-200'
                : 'border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            <LinkedInIcon className="h-4 w-4" />
          </a>
        </div>
      </div>
      <div className="mx-auto mt-6 max-w-6xl border-t border-white/[0.06] px-4 pt-6 text-xs text-zinc-500 sm:flex sm:items-center sm:justify-between sm:px-6">
        <p>© {CURRENT_YEAR} {profile.name}. Built with React, TypeScript &amp; Tailwind CSS.</p>
        <div className="mt-2 flex items-center gap-4 sm:mt-0">
          <span>Verified against local project repositories</span>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 text-zinc-500 transition-colors hover:text-zinc-300"
          >
            <Lock className="h-3 w-3" />
            {isAdmin ? 'Admin Active' : 'Admin'}
          </Link>
        </div>
      </div>
    </footer>
  );
}

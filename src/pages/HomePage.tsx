import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Code2,
  Database,
  Download,
  ExternalLink,
  GraduationCap,
  Layers,
  Mail,
  Pencil,
  Server,
  Terminal,
  Wrench,
} from 'lucide-react';
import { GitHubIcon, LinkedInIcon } from '../components/BrandIcons';
import { ProjectCard } from '../components/ProjectCard';
import { ContactSection } from '../components/ContactSection';
import { usePortfolio } from '../context/portfolioStore';
import type { EditTarget } from '../components/AdminEditModal';

interface HomePageProps {
  onOpenResume: () => void;
  onEdit: (target: EditTarget) => void;
}

type ProjectFilter = 'all' | 'backend' | 'analytics';

const SKILL_ICONS: Record<string, typeof Code2> = {
  languages: Code2,
  backend: Server,
  databases: Database,
  analytics: BarChart3,
  web: Layers,
  tools: Wrench,
};

function EditButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
    >
      <Pencil className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

export function HomePage({ onOpenResume, onEdit }: HomePageProps) {
  const { profile, skills, projects, isAdmin } = usePortfolio();
  const [filter, setFilter] = useState<ProjectFilter>('all');
  const location = useLocation();

  useEffect(() => {
    document.title = `${profile.name} — Software Developer, Backend Engineer & Data Analyst`;
  }, [profile.name]);

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 60);
      }
    }
  }, [location.hash]);

  const backendProjects = projects.filter((p) => p.domain === 'backend');
  const analyticsProjects = projects.filter((p) => p.domain === 'analytics');

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main>
      {/* HERO SECTION */}
      <section className="bg-grid-pattern relative overflow-hidden border-b border-white/[0.08]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-40 h-96 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.18),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="lg:col-span-7"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {profile.availabilityBadge}
                </div>
                {isAdmin && (
                  <EditButton
                    label="Edit Hero"
                    onClick={() => onEdit({ section: 'hero' })}
                  />
                )}
              </div>

              <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                {profile.hero.heading}
              </h1>

              <p className="mt-4 text-lg font-medium text-indigo-300 sm:text-xl">
                {profile.hero.tagline}
              </p>

              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                {profile.hero.supportingText}
              </p>

              {/* Hero CTAs */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('projects')}
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-white"
                >
                  View My Projects
                  <ArrowDownRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenResume}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-900/80 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-indigo-400/50 hover:bg-zinc-800"
                >
                  <Download className="h-4 w-4 text-indigo-400" />
                  Download Resume
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('contact')}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/[0.04] hover:text-white"
                >
                  <Mail className="h-4 w-4" />
                  Contact Me
                </button>
              </div>

              {/* Social Links */}
              <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
                <a
                  href={profile.contact.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111115] px-3 py-1.5 text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
                >
                  <GitHubIcon className="h-3.5 w-3.5" />
                  GitHub (@{profile.contact.githubHandle})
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
                  className={`inline-flex items-center gap-1.5 rounded-lg border bg-[#111115] px-3 py-1.5 transition-colors ${
                    profile.contact.linkedinIsPlaceholder
                      ? 'border-amber-500/25 text-amber-200/90 hover:border-amber-400/50'
                      : 'border-white/10 text-zinc-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <LinkedInIcon
                    className={`h-3.5 w-3.5 ${
                      profile.contact.linkedinIsPlaceholder
                        ? 'text-amber-300'
                        : 'text-indigo-300'
                    }`}
                  />
                  {profile.contact.linkedinIsPlaceholder
                    ? 'LinkedIn (Placeholder)'
                    : 'LinkedIn'}
                </a>
              </div>
            </motion.div>

            {/* Right: 30-Second Recruiter Snapshot */}
            <motion.aside
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
              className="rounded-2xl border border-white/10 bg-[#101014]/95 p-6 shadow-2xl lg:col-span-5"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <span className="inline-flex items-center gap-2 font-mono text-xs text-zinc-300">
                  <Terminal className="h-3.5 w-3.5 text-indigo-400" />
                  profile.snapshot
                </span>
                <span className="font-mono text-[11px] text-zinc-500">
                  2 Domains · {projects.length} Projects
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/[0.06] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                      <Server className="h-3.5 w-3.5" />
                      Backend &amp; Software Engineering
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      Java · Spring Boot
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-col gap-1.5 text-xs">
                    {backendProjects.map((proj) => (
                      <Link
                        key={proj.slug}
                        to={`/projects/${proj.slug}`}
                        className="flex items-center justify-between rounded-lg bg-black/30 px-2.5 py-1.5 text-zinc-200 transition-colors hover:bg-black/50"
                      >
                        <span>{proj.title}</span>
                        <span className="truncate pl-2 font-mono text-[11px] text-indigo-300">
                          {proj.slug === 'smartqueue'
                            ? '201 vs 409 Lock'
                            : 'JUnit · @Async Mail'}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                      <BarChart3 className="h-3.5 w-3.5" />
                      Data Analytics &amp; BI
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400">
                      SQL · Python · BI
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-col gap-1.5 text-xs">
                    {analyticsProjects.map((proj) => (
                      <Link
                        key={proj.slug}
                        to={`/projects/${proj.slug}`}
                        className="flex items-center justify-between rounded-lg bg-black/30 px-2.5 py-1.5 text-zinc-200 transition-colors hover:bg-black/50"
                      >
                        <span>{proj.title}</span>
                        <span className="truncate pl-2 font-mono text-[11px] text-emerald-300">
                          {proj.slug === 'financial-analytics'
                            ? 'ETL · MySQL · Power BI'
                            : 'PostgreSQL · dbt · SQL'}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/[0.08] pt-4 text-xs">
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                  <p className="text-[11px] text-zinc-500">Postgraduate</p>
                  <p className="mt-0.5 font-medium text-zinc-200">
                    CDAC PGCP-AC (2026)
                  </p>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                  <p className="text-[11px] text-zinc-500">Undergraduate</p>
                  <p className="mt-0.5 font-medium text-zinc-200">
                    B.Tech Mech (2020)
                  </p>
                </div>
              </div>
            </motion.aside>
          </div>
        </div>
      </section>

      {/* FEATURED PROJECTS SECTION */}
      <section id="projects" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <p className="font-mono text-xs uppercase tracking-wider text-indigo-400">
                Selected Work
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                Four Projects Across Backend Engineering &amp; Data Analytics
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Each case study documents real architecture, database design,
                code-level implementation, and verified problem-solving from my
                project repositories.
              </p>
            </div>

            {/* Domain Filter Pills */}
            <div
              role="tablist"
              aria-label="Filter projects by domain"
              className="inline-flex shrink-0 flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-[#111115] p-1 sm:flex-nowrap"
            >
              {(
                [
                  { id: 'all', label: `All Projects (${projects.length})` },
                  {
                    id: 'backend',
                    label: `Backend & Software (${backendProjects.length})`,
                  },
                  {
                    id: 'analytics',
                    label: `Data Analytics (${analyticsProjects.length})`,
                  },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-zinc-100 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category 1: Backend & Software Development */}
          {(filter === 'all' || filter === 'backend') && (
            <div className="mt-12">
              <div className="mb-5 flex items-center justify-between border-b border-white/[0.08] pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-300">
                    <Server className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-zinc-100">
                      Backend &amp; Software Development
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Java, Spring Boot, REST APIs, MySQL concurrency, JUnit &amp; Mockito
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-zinc-500">
                  {backendProjects.length} Projects
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {backendProjects.map((project, idx) => (
                  <ProjectCard
                    key={project.slug}
                    project={project}
                    index={idx}
                    onEdit={
                      isAdmin
                        ? (slug) => onEdit({ section: 'project', slug })
                        : undefined
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {/* Category 2: Data Analytics */}
          {(filter === 'all' || filter === 'analytics') && (
            <div className="mt-12">
              <div className="mb-5 flex items-center justify-between border-b border-white/[0.08] pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                    <BarChart3 className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-zinc-100">
                      Data Analytics
                    </h3>
                    <p className="text-xs text-zinc-500">
                      SQL window analytics, Python ETL/ELT, dbt modeling, MySQL, PostgreSQL &amp; Power BI
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-zinc-500">
                  {analyticsProjects.length} Projects
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {analyticsProjects.map((project, idx) => (
                  <ProjectCard
                    key={project.slug}
                    project={project}
                    index={idx + backendProjects.length}
                    onEdit={
                      isAdmin
                        ? (slug) => onEdit({ section: 'project', slug })
                        : undefined
                    }
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ABOUT ME SECTION */}
      <section id="about" className="border-t border-white/[0.08] bg-[#0b0b0f] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs uppercase tracking-wider text-indigo-400">
                  About Me
                </p>
                {isAdmin && (
                  <EditButton
                    label="Edit About"
                    onClick={() => onEdit({ section: 'about' })}
                  />
                )}
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                {profile.about.headline}
              </h2>

              <div className="mt-6 rounded-2xl border border-white/[0.08] bg-[#111115] p-5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Target Entry-Level Roles
                </p>
                <ul className="mt-3 space-y-2">
                  {profile.about.targetRoles.map((role) => (
                    <li
                      key={role}
                      className="flex items-center gap-2 text-xs font-medium text-zinc-200"
                    >
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      {role}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-4 text-sm leading-relaxed text-zinc-300 sm:text-base lg:col-span-7">
              {profile.about.paragraphs.map((para, i) => (
                <p key={`${i}-${para.slice(0, 24)}`} className="text-zinc-400">
                  {para}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* TECHNICAL SKILLS SECTION */}
      <section id="skills" className="border-t border-white/[0.08] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-indigo-400">
                Technical Skills
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                Practical Stack Grounded in Real Projects
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Tools, languages, and frameworks applied directly across backend
                APIs, relational databases, ETL pipelines, and BI reporting.
              </p>
            </div>
            {isAdmin && (
              <EditButton
                label="Edit Skills"
                onClick={() => onEdit({ section: 'skills' })}
              />
            )}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {skills.map((category) => {
              const Icon = SKILL_ICONS[category.id] ?? Code2;
              const accentClass =
                category.domain === 'backend'
                  ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300'
                  : category.domain === 'analytics'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-white/10 bg-zinc-900 text-zinc-300';

              return (
                <div
                  key={category.id}
                  className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5 transition-colors hover:border-white/15"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${accentClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-100">
                        {category.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                        {category.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {category.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-white/[0.08] bg-[#0a0a0d] px-2.5 py-1 text-xs font-medium text-zinc-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* EDUCATION, EXPERIENCE & CERTIFICATIONS */}
      <section
        id="background"
        className="border-t border-white/[0.08] bg-[#0b0b0f] py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {isAdmin && (
            <div className="mb-6 flex justify-end">
              <EditButton
                label="Edit Education, Experience & Certifications"
                onClick={() => onEdit({ section: 'background' })}
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
            {/* Education */}
            <div>
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-5 w-5 text-indigo-400" />
                <h2 className="text-xl font-bold tracking-tight text-zinc-100">
                  Education
                </h2>
              </div>

              <div className="mt-6 space-y-4">
                {profile.education.map((edu) => (
                  <div
                    key={edu.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-zinc-100">
                          {edu.degree}
                        </h3>
                        <p className="mt-0.5 text-sm text-indigo-300">
                          {edu.institution}
                        </p>
                      </div>
                      <span className="rounded-full border border-white/10 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-300">
                        {edu.year}
                      </span>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-zinc-400">
                      {edu.highlights.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Experience & Certifications */}
            <div className="space-y-10">
              {/* Professional Experience */}
              <div>
                <div className="flex items-center gap-2.5">
                  <Briefcase className="h-5 w-5 text-emerald-400" />
                  <h2 className="text-xl font-bold tracking-tight text-zinc-100">
                    Professional Experience
                  </h2>
                </div>

                <div className="mt-6 space-y-4">
                  {profile.experience.map((exp) => (
                    <div
                      key={exp.id}
                      className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-semibold text-zinc-100">
                            {exp.company}
                          </h3>
                          <p className="mt-0.5 text-sm text-emerald-300">
                            {exp.role}
                          </p>
                        </div>
                        <span className="rounded-full border border-white/10 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-300">
                          {exp.period}
                        </span>
                      </div>
                      <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-zinc-400">
                        {exp.highlights.map((item) => (
                          <li key={item}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Certifications */}
              <div>
                <div className="flex items-center gap-2.5">
                  <Award className="h-5 w-5 text-amber-300" />
                  <h2 className="text-xl font-bold tracking-tight text-zinc-100">
                    Certifications
                  </h2>
                </div>

                <div className="mt-5 space-y-3">
                  {profile.certifications.map((cert) => (
                    <div
                      key={cert.id}
                      className="rounded-xl border border-white/[0.08] bg-[#111115] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-zinc-100">
                          {cert.title}
                        </h3>
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                            cert.status === 'verified'
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                          }`}
                        >
                          {cert.status === 'verified' ? 'Verified' : 'Placeholder'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">{cert.issuer}</p>
                      <p className="mt-1.5 text-[11px] text-zinc-500">{cert.note}</p>
                      {cert.certificateUrl && (
                        <a
                          href={cert.certificateUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:underline"
                        >
                          View Credential <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <ContactSection
        onEdit={isAdmin ? () => onEdit({ section: 'contact' }) : undefined}
      />
    </main>
  );
}

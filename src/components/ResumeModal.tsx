import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Download, Printer, X } from 'lucide-react';
import { usePortfolio } from '../context/portfolioStore';

interface ResumeModalProps {
  open: boolean;
  onClose: () => void;
}

export function ResumeModal({ open, onClose }: ResumeModalProps) {
  const { profile, projects } = usePortfolio();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const hasUploadedPdf = !profile.contact.resumeIsPlaceholder;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111115] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <h2 id="resume-modal-title" className="text-lg font-semibold text-zinc-100">
              Resume Preview &amp; Download
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Printable summary generated from verified profile details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close resume modal"
            className="rounded-lg border border-white/10 p-1.5 text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!hasUploadedPdf && (
          <div className="no-print mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <p className="font-medium">Resume PDF Placeholder</p>
              <p className="mt-0.5 text-amber-200/80">
                Sign in via <code className="font-mono">/admin</code> and edit
                the Contact &amp; Resume section to upload your PDF directly, or
                use <strong>Print / Save as PDF</strong> below right now.
              </p>
            </div>
          </div>
        )}

        {/* Clean Printable Resume Card */}
        <div className="mt-5 space-y-4 rounded-xl border border-white/[0.08] bg-[#0b0b0f] p-5 text-sm">
          <div className="border-b border-white/[0.08] pb-3">
            <h3 className="text-xl font-bold text-zinc-100">{profile.name}</h3>
            <p className="mt-0.5 text-xs font-medium text-indigo-300">
              {profile.positioning}
            </p>
            <p className="mt-1.5 font-mono text-xs text-zinc-400">
              {profile.contact.email} · {profile.contact.githubUrl}
            </p>
          </div>

          <div>
            <h4 className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Education
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs text-zinc-300">
              {profile.education.map((ed) => (
                <li key={ed.id} className="flex flex-wrap justify-between gap-2">
                  <span>
                    <strong className="text-zinc-100">{ed.degree}</strong> — {ed.institution}
                  </span>
                  <span className="font-mono text-zinc-400">{ed.year}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Experience
            </h4>
            <ul className="mt-2 space-y-1 text-xs text-zinc-300">
              {profile.experience.map((exp) => (
                <li key={exp.id} className="flex flex-wrap justify-between gap-2">
                  <span>
                    <strong className="text-zinc-100">{exp.company}</strong> — {exp.role}
                  </span>
                  <span className="font-mono text-zinc-400">{exp.period}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Selected Projects
            </h4>
            <ul className="mt-2 space-y-2 text-xs text-zinc-300">
              {projects.map((project) => (
                <li key={project.slug} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-100">{project.title}</span>
                    <span className="font-mono text-[11px] text-emerald-300">
                      {project.highlightStat}
                    </span>
                  </div>
                  <p className="mt-1 text-zinc-400">{project.shortDescription}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="no-print mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:bg-zinc-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save as PDF
          </button>
          {hasUploadedPdf && (
            <a
              href={profile.contact.resumePath}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </a>
          )}
        </div>

        <div className="no-print mt-3 flex items-center gap-1.5 text-[11px] text-zinc-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>Print styles automatically hide navigation and modal chrome.</span>
        </div>
      </div>
    </div>
  );
}

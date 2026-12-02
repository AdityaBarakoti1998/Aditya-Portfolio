import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  Pencil,
  Send,
} from 'lucide-react';
import { GitHubIcon, LinkedInIcon } from './BrandIcons';
import { usePortfolio } from '../context/portfolioStore';

interface ContactSectionProps {
  onEdit?: () => void;
}

interface FormState {
  name: string;
  email: string;
  inquiryType: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactSection({ onEdit }: ContactSectionProps) {
  const { profile } = usePortfolio();
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState<FormState>({
    name: '',
    email: '',
    inquiryType: 'Java Backend / Software Role',
    message: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: focus mailto link cleanly without throwing
    }
  };

  const validate = (state: FormState): FormErrors => {
    const next: FormErrors = {};
    if (state.name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (!EMAIL_REGEX.test(state.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (state.message.trim().length < 15) {
      next.message = 'Please include a short message (at least 15 characters).';
    }
    return next;
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setSubmitted(false);
      return;
    }
    setSubmitted(true);
  };

  const mailtoHref = `mailto:${profile.contact.email}?subject=${encodeURIComponent(
    `[Portfolio Inquiry] ${form.inquiryType} — ${form.name || 'Recruiter'}`
  )}&body=${encodeURIComponent(
    `From: ${form.name} (${form.email})\n\n${form.message}`
  )}`;

  return (
    <section id="contact" className="border-t border-white/[0.08] py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-wider text-indigo-400">
              Contact
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              Let&apos;s connect about engineering &amp; analytics roles
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              I am actively seeking entry-level opportunities in Java Backend
              Development, Software Development, SQL / Data Analytics, Business
              Intelligence, and IT Operations across India.
            </p>
          </div>

          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3.5 py-2 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Contact &amp; Resume
            </button>
          )}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Direct Channels */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-indigo-300">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-zinc-400">Email</p>
                    <a
                      href={`mailto:${profile.contact.email}`}
                      className="text-sm font-semibold text-zinc-100 hover:text-indigo-300"
                    >
                      {profile.contact.email}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={copyEmail}
                  aria-label="Copy email address"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <p className="mt-3 text-[11px] text-zinc-500">
                {profile.contact.emailNote}
              </p>
            </div>

            <a
              href={profile.contact.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-5 transition-colors hover:border-white/20"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-200">
                  <GitHubIcon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-zinc-400">GitHub</p>
                  <p className="text-sm font-semibold text-zinc-100">
                    github.com/{profile.contact.githubHandle}
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-emerald-400">Verified</span>
            </a>

            {profile.contact.linkedinIsPlaceholder ? (
              <div className="rounded-2xl border border-amber-500/25 bg-[#111115] p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300">
                      <LinkedInIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-zinc-400">LinkedIn</p>
                      <a
                        href={profile.contact.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-semibold text-amber-200 hover:underline"
                      >
                        LinkedIn Profile (Placeholder)
                      </a>
                    </div>
                  </div>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                    Placeholder
                  </span>
                </div>
                <p className="mt-3 text-[11px] text-zinc-400">
                  {profile.contact.linkedinPlaceholderLabel}
                </p>
              </div>
            ) : (
              <a
                href={profile.contact.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#111115] p-5 transition-colors hover:border-white/20"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-indigo-300">
                    <LinkedInIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-zinc-400">LinkedIn</p>
                    <p className="text-sm font-semibold text-zinc-100">
                      Connect on LinkedIn
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-emerald-400">Verified</span>
              </a>
            )}
          </div>

          {/* Right: Validated Contact Form */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#111115] p-6 lg:col-span-7">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => {
                      setForm({ ...form, name: e.target.value });
                      if (errors.name) setErrors({ ...errors, name: undefined });
                    }}
                    placeholder="Priya Sharma"
                    aria-invalid={Boolean(errors.name)}
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090b] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-400 focus:outline-none"
                  />
                  {errors.name && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-400">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Work / Personal Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      if (errors.email) setErrors({ ...errors, email: undefined });
                    }}
                    placeholder="recruiter@company.com"
                    aria-invalid={Boolean(errors.email)}
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090b] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-400 focus:outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-400">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-type"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Opportunity Focus
                </label>
                <select
                  id="contact-type"
                  value={form.inquiryType}
                  onChange={(e) =>
                    setForm({ ...form, inquiryType: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090b] px-3.5 py-2.5 text-sm text-zinc-100 focus:border-indigo-400 focus:outline-none"
                >
                  <option>Java Backend / Software Role</option>
                  <option>SQL / Data Analytics / BI Role</option>
                  <option>Technical Support / IT Operations</option>
                  <option>Project Discussion / Collaboration</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={form.message}
                  onChange={(e) => {
                    setForm({ ...form, message: e.target.value });
                    if (errors.message)
                      setErrors({ ...errors, message: undefined });
                  }}
                  placeholder="Share role details, interview timelines, or questions about SmartQueue, Financial Analytics, Skill Radar, or CDAC Hub..."
                  aria-invalid={Boolean(errors.message)}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090b] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-400 focus:outline-none"
                />
                {errors.message && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-400">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.message}
                  </p>
                )}
              </div>

              {submitted && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <div>
                      <p className="font-semibold">
                        Form validated and ready to send!
                      </p>
                      <p className="mt-1 text-emerald-200/80">
                        Since this static portfolio has no backend mail server
                        attached yet, click below to open your email client
                        pre-filled, or connect Formspree / Web3Forms before
                        deploying.
                      </p>
                      <a
                        href={mailtoHref}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1.5 font-semibold text-zinc-950 hover:bg-emerald-300"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Open in Email Client
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-zinc-500">
                  Client-side validated · No tracking cookies
                </p>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-white"
                >
                  <Send className="h-4 w-4" />
                  Send Message
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

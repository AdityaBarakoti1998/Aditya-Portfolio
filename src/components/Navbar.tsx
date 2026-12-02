import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FileText, LogOut, Menu, Pencil, X } from 'lucide-react';
import { GitHubIcon } from './BrandIcons';
import { usePortfolio } from '../context/portfolioStore';

interface NavbarProps {
  onOpenResume: () => void;
}

const NAV_LINKS = [
  { label: 'Projects', hash: '#projects' },
  { label: 'About', hash: '#about' },
  { label: 'Skills', hash: '#skills' },
  { label: 'Background', hash: '#background' },
  { label: 'Contact', hash: '#contact' },
];

export function Navbar({ onOpenResume }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, isAdmin, adminEmail, logout } = usePortfolio();

  const handleSectionClick = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      return;
    }
    const id = hash.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090b]/85 backdrop-blur-xl">
      {isAdmin && (
        <div className="border-b border-indigo-500/25 bg-indigo-950/40 px-4 py-1.5 text-xs text-indigo-200">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Pencil className="h-3 w-3 text-indigo-300" />
              Admin Edit Mode ({adminEmail})
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/30 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200 hover:bg-black/50"
            >
              <LogOut className="h-3 w-3" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="group flex items-center gap-2.5 text-sm font-semibold tracking-tight text-zinc-100"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 font-mono text-xs font-semibold text-zinc-100 transition-colors group-hover:border-indigo-400/50 group-hover:text-indigo-300">
            {profile.shortName}
          </span>
          <span className="hidden whitespace-nowrap sm:inline md:hidden lg:inline">
            {profile.name}
          </span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => (
            <button
              key={item.hash}
              type="button"
              onClick={() => handleSectionClick(item.hash)}
              className="whitespace-nowrap rounded-md px-3 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-100"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Desktop quick actions */}
        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          <a
            href={profile.contact.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub Profile"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-zinc-900/70 text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
          >
            <GitHubIcon className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={onOpenResume}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-zinc-900/90 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-indigo-400/40 hover:bg-zinc-800"
          >
            <FileText className="h-3.5 w-3.5 text-indigo-400" />
            Resume
          </button>
          <button
            type="button"
            onClick={() => handleSectionClick('#contact')}
            className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white"
          >
            Contact Me
          </button>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-300 md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-[#0b0b0f] px-4 py-4 md:hidden">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <button
                key={item.hash}
                type="button"
                onClick={() => handleSectionClick(item.hash)}
                className="rounded-lg px-3 py-2 text-left text-sm text-zinc-300 transition-colors hover:bg-white/[0.05] hover:text-white"
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenResume();
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200"
            >
              <FileText className="h-3.5 w-3.5 text-indigo-400" />
              Resume
            </button>
            <button
              type="button"
              onClick={() => handleSectionClick('#contact')}
              className="inline-flex flex-1 items-center justify-center rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950"
            >
              Contact Me
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

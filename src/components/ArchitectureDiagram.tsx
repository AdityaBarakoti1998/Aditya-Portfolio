import { ArrowRight } from 'lucide-react';
import type { ArchitectureNode } from '../data/projects';

interface ArchitectureDiagramProps {
  title: string;
  subtitle: string;
  nodes: ArchitectureNode[];
}

const TONE_CLASSES: Record<NonNullable<ArchitectureNode['tone']>, string> = {
  indigo: 'border-indigo-500/35 bg-indigo-500/[0.07]',
  emerald: 'border-emerald-500/35 bg-emerald-500/[0.07]',
  amber: 'border-amber-500/35 bg-amber-500/[0.07]',
  zinc: 'border-white/10 bg-zinc-900/80',
};

const DOT_CLASSES: Record<NonNullable<ArchitectureNode['tone']>, string> = {
  indigo: 'bg-indigo-400',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  zinc: 'bg-zinc-400',
};

export function ArchitectureDiagram({
  title,
  subtitle,
  nodes,
}: ArchitectureDiagramProps) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#101014] p-5 sm:p-6">
      <div className="mb-5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-indigo-300">
          Verified System Flow
        </p>
        <h3 className="mt-1 text-base font-semibold text-zinc-100">{title}</h3>
        <p className="mt-1 text-xs text-zinc-400">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-4 lg:gap-4">
        {nodes.map((node, index) => {
          const tone = node.tone ?? 'zinc';
          return (
            <div key={node.label} className="relative flex items-stretch">
              <div
                className={`flex w-full flex-col justify-between rounded-xl border p-4 ${TONE_CLASSES[tone]}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400">
                      <span className={`h-2 w-2 rounded-full ${DOT_CLASSES[tone]}`} />
                      0{index + 1}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">
                      {node.sublabel}
                    </span>
                  </div>
                  <h4 className="mt-2.5 text-sm font-semibold text-zinc-100">
                    {node.label}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {node.detail}
                  </p>
                </div>
              </div>

              {index < nodes.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden items-center justify-center pl-1 text-zinc-600 lg:flex"
                >
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

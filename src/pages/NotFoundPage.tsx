import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-xs uppercase tracking-wider text-indigo-400">
        404 — Route Not Found
      </p>
      <h1 className="mt-3 text-3xl font-bold text-white">
        This page doesn&apos;t exist
      </h1>
      <p className="mt-2 text-sm text-zinc-400">
        Return to the portfolio homepage to explore Aditya Barakoti&apos;s
        projects and background.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Homepage
      </Link>
    </main>
  );
}

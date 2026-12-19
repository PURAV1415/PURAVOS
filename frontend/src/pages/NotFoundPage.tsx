import { Link } from 'react-router-dom';
import { ArrowLeft, Home, SquareTerminal } from 'lucide-react';
import BackgroundFx from '../components/layout/BackgroundFx';

/** 404 page in the terminal aesthetic. */
export default function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-16 text-center">
      <BackgroundFx />
      <div className="w-full max-w-xl">
        <div className="glass-card overflow-hidden text-left">
          <div className="flex items-center gap-2 border-b border-slate-700/50 bg-slate-950/50 px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" aria-hidden="true" />
            <span className="ml-2 font-mono text-[11px] tracking-wider text-dim">purav.os — error</span>
          </div>
          <div className="p-6 font-mono text-sm leading-relaxed sm:p-8">
            <p className="text-emerald-300">
              <span className="text-dim">visitor@purav:~$</span> cd /requested-page
            </p>
            <p className="mt-3 text-rose-300">bash: cd: /requested-page: No such file or directory</p>
            <p className="mt-1 text-rose-300">
              <span className="text-dim">exit code:</span> 404
            </p>
            <p className="mt-5 text-slate-300">
              <span className="text-dim">#</span> This route does not exist in PURAV.OS. It may have been moved, or the
              link was mistyped.
            </p>
            <p className="mt-4 flex items-center gap-2 text-emerald-300">
              <SquareTerminal className="h-4 w-4" aria-hidden="true" />
              visitor@purav:~$<span className="terminal-cursor relative inline-block h-4 w-2 translate-y-0.5" aria-hidden="true" />
            </p>
          </div>
        </div>

        <h1 className="mt-8 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          404 <span className="bg-gradient-to-r from-sky-300 to-violet-300 bg-clip-text text-transparent">— page not found</span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-fog">
          The page you were looking for is not part of this portfolio. Head back to the terminal or jump straight into
          the portfolio.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="btn btn-primary">
            <Home className="h-4 w-4" aria-hidden="true" />
            Return to PURAV.OS
          </Link>
          <Link to="/admin/login" className="btn btn-ghost">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Admin login
          </Link>
        </div>
      </div>
    </div>
  );
}

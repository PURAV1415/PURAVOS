import { ArrowRight, Mail, MapPin, SquareTerminal, Sparkles } from 'lucide-react';
import { GithubIcon as Github, LinkedinIcon as Linkedin } from '../icons/BrandIcons';
import type { Profile } from '../../types';
import { initialsOf } from '../../utils/format';
import { scrollToSection } from '../../utils/motion';
import { SYLLABUS_ACE_HIGHLIGHTS } from '../../utils/offlineSnapshot';

interface HeroSectionProps {
  profile: Profile;
  projectCount: number;
  onOpenTerminal: () => void;
  loading?: boolean;
}

/** Landing section: name, positioning statement, primary actions and an identity card. */
export default function HeroSection({ profile, projectCount, onOpenTerminal, loading = false }: HeroSectionProps) {
  const initials = initialsOf(profile.name);

  return (
    <section id="home" aria-labelledby="hero-title" className="relative overflow-hidden pb-16 pt-28 sm:pb-24 sm:pt-36">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 font-mono text-[11px] font-medium tracking-wide text-sky-200">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {loading ? 'SYNCING LIVE DATA…' : 'WELCOME TO PURAV.OS'}
          </p>

          <h1
            id="hero-title"
            className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Hi, I&apos;m{' '}
            <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-violet-300 bg-clip-text text-transparent">
              {profile.name}
            </span>
            .
          </h1>

          <p className="mt-4 text-lg font-semibold text-sky-200 sm:text-xl">{profile.headline}</p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-fog sm:text-lg">{profile.heroDescription}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary" onClick={() => scrollToSection('projects')}>
              View Projects
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => scrollToSection('contact')}>
              <Mail className="h-4 w-4" aria-hidden="true" />
              Get in Touch
            </button>
            <button type="button" className="btn btn-ghost font-mono text-xs" onClick={onOpenTerminal}>
              <SquareTerminal className="h-4 w-4" aria-hidden="true" />
              Open Terminal
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-fog">
            {profile.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition hover:text-white"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                GitHub
              </a>
            )}
            {profile.linkedinUrl && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition hover:text-white"
              >
                <Linkedin className="h-4 w-4" aria-hidden="true" />
                LinkedIn
              </a>
            )}
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-sky-300" aria-hidden="true" />
              {profile.location}
            </span>
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-300" aria-hidden="true" />
              {profile.college} · {profile.education}
            </span>
          </div>
        </div>

        {/* Identity card */}
        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-sky-500/20 via-violet-500/10 to-cyan-400/10 blur-2xl" aria-hidden="true" />
          <div className="glass-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-700/50 bg-slate-950/50 px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" aria-hidden="true" />
              <span className="ml-2 font-mono text-[11px] tracking-wider text-dim">identity.card</span>
            </div>

            <div className="p-6">
              <div className="flex items-center gap-4">
                {profile.photoUrl ? (
                  <img
                    src={profile.photoUrl}
                    alt={`Portrait of ${profile.name}`}
                    className="h-20 w-20 rounded-2xl border border-sky-400/30 object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div
                    className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-sky-400/30 bg-gradient-to-br from-sky-500/25 to-violet-500/20 font-mono text-2xl font-bold text-sky-100"
                    role="img"
                    aria-label={`${profile.name} initials`}
                  >
                    {initials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold text-white">{profile.name}</p>
                  <p className="mt-0.5 text-sm leading-snug text-fog">{profile.identity}</p>
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl border border-slate-700/50 bg-slate-950/40 px-2 py-3">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-dim">Projects</dt>
                  <dd className="mt-1 text-xl font-bold text-sky-200">{projectCount}</dd>
                </div>
                <div className="rounded-xl border border-slate-700/50 bg-slate-950/40 px-2 py-3">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-dim">Focus</dt>
                  <dd className="mt-1 text-xs font-semibold leading-tight text-sky-200">Full Stack · AI/ML</dd>
                </div>
                <div className="rounded-xl border border-slate-700/50 bg-slate-950/40 px-2 py-3">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-dim">Year</dt>
                  <dd className="mt-1 text-xs font-semibold leading-tight text-sky-200">Third Year CSE</dd>
                </div>
              </dl>

              <div className="mt-6 rounded-xl border border-slate-700/50 bg-slate-950/50 p-4 font-mono text-xs leading-relaxed">
                <p className="text-emerald-300">
                  <span className="text-dim">visitor@purav:~$</span> whoami
                </p>
                <p className="mt-1.5 text-slate-200">{profile.identity}</p>
                <p className="mt-1 text-sky-300/90">&quot;{profile.tagline}&quot;</p>
                <p className="mt-1.5 text-dim">
                  {SYLLABUS_ACE_HIGHLIGHTS[0]} · {SYLLABUS_ACE_HIGHLIGHTS[1]}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-14 hidden max-w-6xl px-6 sm:block">
        <button
          type="button"
          onClick={() => scrollToSection('about')}
          className="group inline-flex flex-col items-center gap-2 text-xs text-dim transition hover:text-sky-300"
          aria-label="Scroll to About section"
        >
          <span className="font-mono tracking-[0.2em]">SCROLL TO EXPLORE</span>
          <span className="flex h-8 w-5 items-start justify-center rounded-full border border-slate-600 p-1">
            <span className="animate-scroll-dot h-1.5 w-1.5 rounded-full bg-sky-300" aria-hidden="true" />
          </span>
        </button>
      </div>
    </section>
  );
}

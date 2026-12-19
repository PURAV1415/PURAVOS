import { useState } from 'react';
import { ArrowUpRight, ChevronDown, ExternalLink, FolderGit2, Sparkles, Star } from 'lucide-react';
import type { ComponentType } from 'react';
import { GithubIcon } from '../icons/BrandIcons';
import type { Project } from '../../types';
import { cn } from '../../utils/cn';
import { initialsOf, isPlaceholderText, truncate } from '../../utils/format';
import { SYLLABUS_ACE_HIGHLIGHTS } from '../../utils/offlineSnapshot';
import Reveal from '../animations/Reveal';
import SectionHeading from './SectionHeading';

interface ProjectsSectionProps {
  projects: Project[];
  loading?: boolean;
}

function ProjectsSkeleton() {
  return (
    <div className="mt-10 space-y-5" aria-hidden="true" data-testid="projects-loading">
      <div className="glass-card animate-pulse p-6 sm:p-8">
        <div className="h-4 w-28 rounded bg-slate-700/60" />
        <div className="mt-4 h-8 w-56 rounded bg-slate-700/60" />
        <div className="mt-4 h-4 w-full max-w-xl rounded bg-slate-700/50" />
        <div className="mt-2 h-4 w-2/3 rounded bg-slate-700/50" />
        <div className="mt-6 flex gap-2">
          <div className="h-7 w-20 rounded-full bg-slate-700/50" />
          <div className="h-7 w-24 rounded-full bg-slate-700/50" />
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="glass-card animate-pulse p-6">
            <div className="h-5 w-44 rounded bg-slate-700/60" />
            <div className="mt-3 h-4 w-full rounded bg-slate-700/50" />
            <div className="mt-2 h-4 w-3/4 rounded bg-slate-700/50" />
          </div>
        ))}
      </div>
    </div>
  );
}

function LinkSlot({ href, label, icon: Icon }: { href: string | null; label: string; icon: ComponentType<{ className?: string }> }) {
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-ghost btn-sm"
        aria-label={`${label} (opens in a new tab)`}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
        <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
      </a>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-600/60 px-2.5 py-1.5 text-xs text-dim"
      data-testid="link-not-added"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label} not added yet
    </span>
  );
}

interface ProjectCardProps {
  project: Project;
  featured?: boolean;
  index: number;
}

/** A single project card. The featured variant is larger and shows SyllabusAce's verified highlights. */
function ProjectCard({ project, featured = false, index }: ProjectCardProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = `project-details-${project.slug}`;
  const isSyllabusAce = project.slug === 'syllabusace';
  const monogram = initialsOf(project.name);

  const detailItems = [
    { label: 'Problem', value: project.problemStatement },
    { label: 'My contribution', value: project.personalContribution },
    { label: 'Overview', value: project.fullDescription },
  ].filter((item): item is { label: string; value: string } => Boolean(item.value && item.value.trim()));

  return (
    <article
      className={cn('glass-card glass-card-hover flex h-full flex-col overflow-hidden', featured && 'md:col-span-2')}
      data-testid="project-card"
      data-slug={project.slug}
      aria-labelledby={`project-title-${project.slug}`}
    >
      {featured && (
        <div className="relative flex min-h-[150px] items-center justify-between gap-4 overflow-hidden border-b border-slate-700/50 bg-gradient-to-br from-sky-500/20 via-violet-500/10 to-transparent px-6 py-5 sm:px-8">
          <div className="absolute inset-0 bg-grid opacity-60" aria-hidden="true" />
          <div className="relative flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border border-sky-300/40 bg-sky-400/15 font-mono text-lg font-bold text-sky-100">
              {monogram}
            </span>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-sky-300">Featured Project</p>
              <p className="mt-0.5 text-sm text-fog">First hackathon-winning build · first deployed project</p>
            </div>
          </div>
          <span className="relative inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-300/10 px-3 py-1 text-xs font-medium text-amber-200">
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
            Featured
          </span>
        </div>
      )}

      <div className={cn('flex flex-1 flex-col p-6', featured && 'sm:p-8')}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-dim">
              {featured ? '01 · Showcase' : `${String(index + 1).padStart(2, '0')} · Project`}
            </p>
            <h3
              id={`project-title-${project.slug}`}
              className={cn('mt-1.5 font-bold tracking-tight text-white', featured ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl')}
            >
              {project.name}
            </h3>
          </div>
          {featured && project.imageUrl && (
            <img
              src={project.imageUrl}
              alt={`${project.name} preview`}
              className="hidden h-16 w-28 rounded-xl border border-slate-700/60 object-cover sm:block"
              loading="lazy"
            />
          )}
        </div>

        {isSyllabusAce && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Verified highlights of SyllabusAce">
            {SYLLABUS_ACE_HIGHLIGHTS.map((highlight) => (
              <li
                key={highlight}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-400/10 px-2.5 py-1 text-xs font-medium text-sky-100"
              >
                <Sparkles className="h-3 w-3 text-sky-300" aria-hidden="true" />
                {highlight}
              </li>
            ))}
          </ul>
        )}

        <p
          className={cn(
            'mt-4 leading-relaxed',
            featured ? 'text-[15px] text-slate-200/90 sm:text-base' : 'text-sm text-fog',
            isPlaceholderText(project.shortDescription) &&
              'rounded-lg border border-dashed border-amber-300/25 bg-amber-300/5 p-3 text-amber-100/80 italic',
          )}
        >
          {featured ? project.shortDescription : truncate(project.shortDescription, 190)}
        </p>

        {project.technologies.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies">
            {project.technologies.map((technology) => (
              <li key={technology} className="chip chip-muted">
                {technology}
              </li>
            ))}
          </ul>
        )}

        {expanded && detailItems.length > 0 && (
          <div id={detailsId} className="mt-5 space-y-4 border-t border-slate-700/50 pt-5" data-testid="project-details">
            {detailItems.map((item) => (
              <div key={item.label}>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-sky-300">{item.label}</p>
                <p
                  className={cn(
                    'mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-200/90',
                    isPlaceholderText(item.value) &&
                      'rounded-lg border border-dashed border-amber-300/25 bg-amber-300/5 p-3 text-amber-100/80 italic',
                  )}
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-1 flex-col justify-end gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <LinkSlot href={project.githubUrl} label="GitHub" icon={GithubIcon} />
            <LinkSlot href={project.demoUrl} label="Live demo" icon={ExternalLink} />
          </div>
          <div className="flex items-center justify-between gap-3">
            {detailItems.length > 0 ? (
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                aria-expanded={expanded}
                aria-controls={detailsId}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 transition hover:text-sky-200"
              >
                {expanded ? 'Hide details' : 'View details'}
                <ChevronDown
                  className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-dim">
                <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
                Details will be added soon
              </span>
            )}
            {featured && (
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-dim">Shipped &amp; in use</span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * Projects showcase. The featured project (SyllabusAce) gets a full-width spotlight
 * card; the rest are displayed in a responsive grid. PREEMINENT is pinned last on the
 * server regardless of ordering changes made in the admin dashboard.
 */
export default function ProjectsSection({ projects, loading = false }: ProjectsSectionProps) {
  const featured = projects.find((project) => project.featured) ?? projects[0];
  const others = projects.filter((project) => project !== featured);

  return (
    <section id="projects" aria-labelledby="projects-title" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          index="03"
          label="Projects"
          title="Things I've built and shipped."
          description="From hackathon-winning tools to experiments in the making. Entries marked as placeholders are still being documented."
        />
        <h2 id="projects-title" className="sr-only">
          Projects
        </h2>

        {loading && projects.length === 0 ? (
          <ProjectsSkeleton />
        ) : projects.length === 0 ? (
          <p className="mt-10 text-sm text-fog">No projects have been published yet.</p>
        ) : (
          <div className="mt-10 space-y-5">
            {featured && (
              <Reveal>
                <div className="grid">
                  <ProjectCard project={featured} featured index={0} />
                </div>
              </Reveal>
            )}
            {others.length > 0 && (
              <ul className="grid gap-5 md:grid-cols-2">
                {others.map((project, index) => (
                  <li key={project.id} className="h-full">
                    <Reveal delay={(index % 2) * 0.06} className="h-full">
                      <ProjectCard project={project} index={index + 1} />
                    </Reveal>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

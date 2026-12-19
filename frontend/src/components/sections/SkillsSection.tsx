import { Braces, LayoutTemplate, Server, Wrench, type LucideIcon } from 'lucide-react';
import type { Skill, SkillCategory } from '../../types';
import { groupSkills } from '../../utils/format';
import Reveal from '../animations/Reveal';
import SectionHeading from './SectionHeading';

const CATEGORY_ICONS: Record<SkillCategory, LucideIcon> = {
  PROGRAMMING: Braces,
  FRONTEND: LayoutTemplate,
  BACKEND: Server,
  TOOLS: Wrench,
};

const CATEGORY_ACCENTS: Record<SkillCategory, string> = {
  PROGRAMMING: 'from-sky-400/20 to-transparent text-sky-300 border-sky-400/25',
  FRONTEND: 'from-cyan-400/20 to-transparent text-cyan-300 border-cyan-400/25',
  BACKEND: 'from-violet-400/20 to-transparent text-violet-300 border-violet-400/25',
  TOOLS: 'from-emerald-400/20 to-transparent text-emerald-300 border-emerald-400/25',
};

interface SkillsSectionProps {
  skills: Skill[];
  loading?: boolean;
}

function SkillsSkeleton() {
  return (
    <div className="mt-10 grid gap-5 sm:grid-cols-2" aria-hidden="true" data-testid="skills-loading">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="glass-card animate-pulse p-6">
          <div className="h-5 w-36 rounded bg-slate-700/60" />
          <div className="mt-5 flex gap-2">
            <div className="h-7 w-16 rounded-full bg-slate-700/50" />
            <div className="h-7 w-20 rounded-full bg-slate-700/50" />
            <div className="h-7 w-14 rounded-full bg-slate-700/50" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Technical skills grouped into fixed categories, rendered from live API data. */
export default function SkillsSection({ skills, loading = false }: SkillsSectionProps) {
  const groups = groupSkills(skills);

  return (
    <section id="skills" aria-labelledby="skills-title" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          index="02"
          label="Technical Skills"
          title="Tools I use to turn ideas into working software."
          description="The languages, frameworks and platforms I have worked with so far — a toolkit that keeps growing."
        />
        <h2 id="skills-title" className="sr-only">
          Technical Skills
        </h2>

        {loading && groups.length === 0 ? (
          <SkillsSkeleton />
        ) : groups.length === 0 ? (
          <p className="mt-10 text-sm text-fog">No skills have been published yet.</p>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {groups.map((group, index) => {
              const Icon = CATEGORY_ICONS[group.category];
              return (
                <Reveal key={group.category} delay={index * 0.06} className="glass-card glass-card-hover p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`grid h-10 w-10 place-items-center rounded-xl border bg-gradient-to-br ${CATEGORY_ACCENTS[group.category]}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="text-base font-semibold text-white">{group.label}</h3>
                    </div>
                    <span className="font-mono text-xs text-dim">
                      {group.skills.length} {group.skills.length === 1 ? 'skill' : 'skills'}
                    </span>
                  </div>

                  <ul className="mt-5 flex flex-wrap gap-2" aria-label={`${group.label} skills`}>
                    {group.skills.map((skill) => (
                      <li key={skill.id} className="chip">
                        <span className="h-1.5 w-1.5 rounded-full bg-sky-300/80" aria-hidden="true" />
                        {skill.name}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

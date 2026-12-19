import { Award, CalendarDays, GraduationCap, Trophy, Users, type LucideIcon } from 'lucide-react';
import type { Achievement, Experience } from '../../types';
import { cn } from '../../utils/cn';
import { formatPeriod } from '../../utils/format';
import Reveal from '../animations/Reveal';
import SectionHeading from './SectionHeading';

interface ExperienceSectionProps {
  experiences: Experience[];
  achievements: Achievement[];
}

const TYPE_META: Record<Experience['type'], { label: string; icon: LucideIcon; badge: string }> = {
  LEADERSHIP: {
    label: 'Leadership',
    icon: Users,
    badge: 'border-sky-400/30 bg-sky-400/10 text-sky-200',
  },
  TRAINING: {
    label: 'Training',
    icon: GraduationCap,
    badge: 'border-violet-400/30 bg-violet-400/10 text-violet-200',
  },
};

/** Leadership & training timeline plus an achievements list. */
export default function ExperienceSection({ experiences, achievements }: ExperienceSectionProps) {
  return (
    <section id="experience" aria-labelledby="experience-title" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          index="04"
          label="Experience & Achievements"
          title="Leading, learning and competing."
          description="Roles that shaped how I work with people, and moments worth celebrating along the way."
        />
        <h2 id="experience-title" className="sr-only">
          Experience and achievements
        </h2>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Timeline */}
          <ol className="relative space-y-5 border-l border-slate-700/60 pl-6" aria-label="Leadership and training timeline">
            {experiences.length === 0 && <li className="text-sm text-fog">No experience entries published yet.</li>}
            {experiences.map((item, index) => {
              const meta = TYPE_META[item.type] ?? TYPE_META.LEADERSHIP;
              const Icon = meta.icon;
              const period = formatPeriod(item.startDate, item.endDate);
              return (
                <li key={item.id} className="relative">
                  <span
                    className="absolute -left-[35px] top-5 grid h-5 w-5 place-items-center rounded-full border border-sky-400/40 bg-[#0a1020]"
                    aria-hidden="true"
                  >
                    <span className="h-2 w-2 rounded-full bg-sky-400" />
                  </span>
                  <Reveal delay={index * 0.05} from="left" className="glass-card glass-card-hover p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider',
                          meta.badge,
                        )}
                      >
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {meta.label}
                      </span>
                      {period && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-dim">
                          <CalendarDays className="h-3 w-3" aria-hidden="true" />
                          {period}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 text-base font-semibold text-white sm:text-lg">{item.title}</h3>
                    {item.organization && <p className="mt-0.5 text-sm font-medium text-sky-300">{item.organization}</p>}
                    {item.description && (
                      <p className="mt-2.5 text-sm leading-relaxed text-fog">{item.description}</p>
                    )}
                  </Reveal>
                </li>
              );
            })}
          </ol>

          {/* Achievements */}
          <div>
            <Reveal className="glass-card p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-amber-300/30 bg-amber-300/10 text-amber-200">
                  <Trophy className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-white">Achievements</h3>
                  <p className="font-mono text-[11px] text-dim">Hackathons &amp; recognitions</p>
                </div>
              </div>

              <ul className="mt-5 space-y-4">
                {achievements.length === 0 && <li className="text-sm text-fog">No achievements published yet.</li>}
                {achievements.map((item) => (
                  <li key={item.id} className="flex items-start gap-3 border-b border-slate-800/70 pb-4 last:border-0 last:pb-0">
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-mist">{item.title}</p>
                      {(item.organization || item.date) && (
                        <p className="mt-0.5 font-mono text-[11px] text-dim">
                          {[item.organization, item.date].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {item.description && <p className="mt-1.5 text-xs leading-relaxed text-fog">{item.description}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

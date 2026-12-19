import {
  Compass,
  GraduationCap,
  Layers,
  MapPin,
  Server,
  Sparkles,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { Profile } from '../../types';
import { splitParagraphs } from '../../utils/format';
import { INTEREST_HIGHLIGHTS } from '../../utils/offlineSnapshot';
import Reveal from '../animations/Reveal';
import SectionHeading from './SectionHeading';

const HIGHLIGHT_ICONS: Record<string, LucideIcon> = {
  layers: Layers,
  server: Server,
  sparkles: Sparkles,
  trophy: Trophy,
  users: Users,
  compass: Compass,
};

interface AboutSectionProps {
  profile: Profile;
}

/** "About Me" split layout: narrative on the left, verified highlight cards on the right. */
export default function AboutSection({ profile }: AboutSectionProps) {
  const paragraphs = splitParagraphs(profile.aboutText);

  return (
    <section id="about" aria-labelledby="about-title" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          index="01"
          label="About Me"
          title="Curious by nature, builder by choice."
          description={profile.philosophy}
        />

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <Reveal from="left" className="glass-card p-6 sm:p-8">
            <h3 id="about-title" className="sr-only">
              About {profile.name}
            </h3>
            <div className="space-y-4 text-[15px] leading-relaxed text-slate-200/90 sm:text-base">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <dl className="mt-8 grid gap-3 border-t border-slate-700/50 pt-6 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-xl border border-slate-700/40 bg-slate-950/40 p-3.5">
                <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-dim">Education</dt>
                  <dd className="mt-0.5 text-sm font-medium text-mist">{profile.education}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-slate-700/40 bg-slate-950/40 p-3.5">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-dim">College</dt>
                  <dd className="mt-0.5 text-sm font-medium text-mist">{profile.college}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-slate-700/40 bg-slate-950/40 p-3.5 sm:col-span-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-dim">Location</dt>
                  <dd className="mt-0.5 text-sm font-medium text-mist">{profile.location}</dd>
                </div>
              </div>
            </dl>
          </Reveal>

          <Reveal from="right" className="space-y-4">
            <p className="section-label">What I&apos;m exploring</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {INTEREST_HIGHLIGHTS.map((highlight) => {
                const Icon = HIGHLIGHT_ICONS[highlight.icon] ?? Sparkles;
                return (
                  <li
                    key={highlight.title}
                    className="glass-card glass-card-hover flex items-start gap-3 p-4"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-sky-400/25 bg-sky-400/10 text-sky-300">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{highlight.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-fog">{highlight.description}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

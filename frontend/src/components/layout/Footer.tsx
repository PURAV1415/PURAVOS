import { ArrowUp, Mail, SquareTerminal } from 'lucide-react';
import { GithubIcon as Github, LinkedinIcon as Linkedin } from '../icons/BrandIcons';
import type { Profile } from '../../types';
import { scrollToSection } from '../../utils/motion';

interface FooterProps {
  profile: Profile;
  onOpenTerminal: () => void;
}

const LINKS = [
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
];

export default function Footer({ profile, onOpenTerminal }: FooterProps) {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-slate-800/70 bg-[#060910]/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-mono text-sm font-bold tracking-[0.18em] text-mist">
            PURAV<span className="text-sky-400">.OS</span>
          </p>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-fog">
            {profile.tagline}
          </p>
          <p className="mt-3 font-mono text-xs text-dim">
            © {year} {profile.name}. All rights reserved.
          </p>
        </div>

        <nav aria-label="Footer">
          <p className="section-label">Navigate</p>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    scrollToSection(link.id);
                  }}
                  className="text-fog transition hover:text-sky-300"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="section-label">Connect</p>
          <div className="mt-3 flex items-center gap-2">
            {profile.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-700/60 text-fog transition hover:border-sky-400/60 hover:text-white"
                aria-label="GitHub profile"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {profile.linkedinUrl && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-700/60 text-fog transition hover:border-sky-400/60 hover:text-white"
                aria-label="LinkedIn profile"
              >
                <Linkedin className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {profile.email && (
              <a
                href={`mailto:${profile.email}`}
                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-700/60 text-fog transition hover:border-sky-400/60 hover:text-white"
                aria-label="Send an email"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-dim">
            <button type="button" onClick={onOpenTerminal} className="inline-flex items-center gap-1.5 transition hover:text-sky-300">
              <SquareTerminal className="h-3.5 w-3.5" aria-hidden="true" />
              Terminal
            </button>
            <a href="/admin/login" className="transition hover:text-sky-300">
              Admin
            </a>
            <button
              type="button"
              onClick={() => scrollToSection('home')}
              className="inline-flex items-center gap-1.5 transition hover:text-sky-300"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              Back to top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

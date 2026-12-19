import { useEffect, useState } from 'react';
import { Menu, SquareTerminal, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { scrollToSection } from '../../utils/motion';
import { useActiveSection } from '../../hooks/useActiveSection';

const LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
] as const;

const SECTION_IDS = LINKS.map((link) => link.id);

interface NavbarProps {
  /** Re-opens the interactive terminal. */
  onOpenTerminal: () => void;
}

/** Sticky, blurred navigation bar tracking the section currently in view. */
export default function Navbar({ onOpenTerminal }: NavbarProps) {
  const active = useActiveSection([...SECTION_IDS]);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    scrollToSection(id);
  };

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300',
        scrolled || open
          ? 'border-slate-700/40 bg-[#080B12]/85 backdrop-blur-xl'
          : 'border-transparent bg-transparent',
      )}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Primary">
        <button
          type="button"
          onClick={() => go('home')}
          className="group flex items-center gap-2 font-mono text-sm font-bold tracking-[0.18em] text-mist"
          aria-label="PURAV.OS — back to top"
        >
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-sky-400/40 bg-sky-400/10 text-sky-300 transition group-hover:border-sky-300 group-hover:bg-sky-400/20">
            <span className="text-xs font-extrabold">P</span>
          </span>
          <span>
            PURAV<span className="text-sky-400">.OS</span>
          </span>
        </button>

        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <li key={link.id}>
              <a
                href={`#${link.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  go(link.id);
                }}
                aria-current={active === link.id ? 'true' : undefined}
                className={cn(
                  'relative rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active === link.id
                    ? 'text-white'
                    : 'text-fog hover:text-white',
                )}
              >
                {link.label}
                <span
                  className={cn(
                    'absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-opacity',
                    active === link.id ? 'opacity-100' : 'opacity-0',
                  )}
                  aria-hidden="true"
                />
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTerminal}
            className="hidden items-center gap-2 rounded-lg border border-sky-400/30 bg-sky-400/10 px-3 py-2 font-mono text-xs font-semibold text-sky-200 transition hover:border-sky-300/70 hover:bg-sky-400/20 sm:inline-flex"
            aria-label="Open the interactive terminal"
          >
            <SquareTerminal className="h-4 w-4" aria-hidden="true" />
            Terminal
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/60 text-mist transition hover:border-sky-400/60 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="border-t border-slate-800/70 bg-[#080B12]/95 px-4 pb-5 pt-3 backdrop-blur-xl lg:hidden">
          <ul className="space-y-1">
            {LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    go(link.id);
                  }}
                  aria-current={active === link.id ? 'true' : undefined}
                  className={cn(
                    'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    active === link.id ? 'bg-sky-400/10 text-white' : 'text-fog hover:bg-slate-800/60 hover:text-white',
                  )}
                >
                  {link.label}
                  <span className="font-mono text-[10px] text-sky-300/70">#{link.id}</span>
                </a>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onOpenTerminal();
            }}
            className="btn btn-ghost mt-3 w-full font-mono text-xs"
          >
            <SquareTerminal className="h-4 w-4" aria-hidden="true" />
            Open Terminal
          </button>
        </div>
      )}
    </header>
  );
}

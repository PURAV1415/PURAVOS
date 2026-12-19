import type { TerminalLineKind } from '../../types';

/**
 * Colour treatment for each kind of terminal output line.
 * Uses the same blue / cyan / violet palette as the portfolio so the terminal
 * and the site feel like one product.
 */
export const LINE_CLASS: Record<TerminalLineKind, string> = {
  system: 'text-sky-300/90',
  command: 'text-sky-200',
  output: 'text-slate-100/90',
  muted: 'text-slate-400/80',
  success: 'text-cyan-300 font-semibold',
  error: 'text-rose-300',
  warning: 'text-amber-300',
  heading: 'text-sky-300 font-bold tracking-wider',
  accent: 'text-violet-300 font-semibold',
};

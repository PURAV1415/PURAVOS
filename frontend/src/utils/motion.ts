/** True while running Vitest — animations are shortened so tests stay fast and deterministic. */
export const IS_TEST = import.meta.env.MODE === 'test';

/** Runtime check for the user's reduced-motion preference. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Smooth scrolling unless the visitor asked for reduced motion. */
export function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}

export function scrollToSection(id: string): void {
  const element = document.getElementById(id);
  if (element) {
    element.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  }
}

export const TERMINAL_BOOT_STEP_MS = IS_TEST ? 0 : 190;
export const GLITCH_DURATION_MS = IS_TEST ? 40 : 720;
export const REDUCED_GLITCH_DURATION_MS = IS_TEST ? 20 : 160;

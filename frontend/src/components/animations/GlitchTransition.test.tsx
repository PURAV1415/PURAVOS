import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GlitchTransition from './GlitchTransition';
import { REDUCED_GLITCH_DURATION_MS, GLITCH_DURATION_MS } from '../../utils/motion';

/** Replaces window.matchMedia for the duration of one test and returns a restore function. */
function setReducedMotion(reduced: boolean): () => void {
  const original = window.matchMedia;
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  });
  return () => Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: original });
}

describe('GlitchTransition', () => {
  let restore: (() => void) | null = null;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    restore?.();
    restore = null;
    vi.useRealTimers();
  });

  it('renders an accessible status overlay and completes after the short reduced-motion duration', () => {
    restore = setReducedMotion(true);
    const onComplete = vi.fn();
    render(<GlitchTransition onComplete={onComplete} />);

    const overlay = screen.getByTestId('glitch-transition');
    expect(overlay).toHaveAttribute('role', 'status');
    expect(overlay).toHaveAttribute('aria-label', 'Entering portfolio');
    // jsdom's CSSOM does not model `animation-duration`; assert the inline style React emits.
    expect(overlay.getAttribute('style')).toContain(`animation-duration: ${REDUCED_GLITCH_DURATION_MS}ms`);
    expect(screen.getByText('ACCESS GRANTED')).toHaveAttribute('data-text', 'ACCESS GRANTED');

    act(() => {
      vi.advanceTimersByTime(REDUCED_GLITCH_DURATION_MS - 1);
    });
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('uses the full animated duration when motion is allowed, and supports a custom label', () => {
    restore = setReducedMotion(false);
    const onComplete = vi.fn();
    render(<GlitchTransition onComplete={onComplete} label="LOADING PORTFOLIO" />);

    expect(screen.getByTestId('glitch-transition').getAttribute('style')).toContain(
      `animation-duration: ${GLITCH_DURATION_MS}ms`,
    );
    expect(screen.getByText('LOADING PORTFOLIO')).toBeInTheDocument();
    expect(GLITCH_DURATION_MS).toBeGreaterThan(REDUCED_GLITCH_DURATION_MS);

    act(() => {
      vi.advanceTimersByTime(GLITCH_DURATION_MS - 1);
    });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('cleans up its timer on unmount', () => {
    restore = setReducedMotion(true);
    const onComplete = vi.fn();
    const { unmount } = render(<GlitchTransition onComplete={onComplete} />);
    unmount();
    act(() => {
      vi.advanceTimersByTime(REDUCED_GLITCH_DURATION_MS + 1000);
    });
    expect(onComplete).not.toHaveBeenCalled();
  });
});

import { useEffect, useState } from 'react';
import { GLITCH_DURATION_MS, REDUCED_GLITCH_DURATION_MS, prefersReducedMotion } from '../../utils/motion';

interface GlitchTransitionProps {
  /** Fired once the transition has finished and the portfolio can be shown. */
  onComplete: () => void;
  /** Text flashed in the centre of the glitch. */
  label?: string;
}

/**
 * Short RGB-split / slice glitch transition shown between the terminal and the
 * portfolio (500–800 ms, ~160 ms under reduced motion). The flicker stays below
 * three flashes per second.
 */
export default function GlitchTransition({ onComplete, label = 'ACCESS GRANTED' }: GlitchTransitionProps) {
  const [reduced] = useState(() => prefersReducedMotion());
  const duration = reduced ? REDUCED_GLITCH_DURATION_MS : GLITCH_DURATION_MS;

  useEffect(() => {
    const timer = window.setTimeout(onComplete, duration);
    return () => window.clearTimeout(timer);
  }, [duration, onComplete]);

  return (
    <div
      className="glitch-overlay"
      data-testid="glitch-transition"
      role="status"
      aria-live="assertive"
      aria-label="Entering portfolio"
      style={{ animationDuration: `${duration}ms` }}
    >
      <div className="glitch-scan" aria-hidden="true" />
      <div className="glitch-stage" aria-hidden="true">
        <span className="glitch-text" data-text={label} style={{ animationDuration: `${duration}ms` }}>
          {label}
        </span>
        <span className="glitch-bar glitch-bar-1" />
        <span className="glitch-bar glitch-bar-2" />
        <span className="glitch-bar glitch-bar-3" />
      </div>
    </div>
  );
}

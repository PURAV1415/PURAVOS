import { useEffect, useMemo, useRef, useState } from 'react';
import type { OutputLine } from '../../types';
import { cn } from '../../utils/cn';
import { LINE_CLASS } from './lineStyles';

interface TypedBlockProps {
  lines: OutputLine[];
  animated: boolean;
  onComplete: () => void;
}

/**
 * Renders a block of command output with a sequential character-typing animation.
 * Screen readers get the complete text once (never every intermediate keystroke) and
 * the prompt unlocks via onComplete as soon as the block has finished rendering.
 */
export default function TypedBlock({ lines, animated, onComplete }: TypedBlockProps) {
  const total = useMemo(() => lines.reduce((sum, line) => sum + line.text.length, 0), [lines]);
  const [revealed, setRevealed] = useState(animated ? 0 : total);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!animated || total === 0) {
      setRevealed(total);
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
      return undefined;
    }

    // Reveal one character per tick, capped at ~850ms for long outputs.
    const stepMs = Math.max(2, Math.min(7, 850 / total));
    let count = 0;
    const timer = window.setInterval(() => {
      count += 1;
      setRevealed(count);
      if (count >= total) {
        window.clearInterval(timer);
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current();
        }
      }
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [animated, total]);

  const complete = revealed >= total;
  let remaining = revealed;

  return (
    <div className="terminal-block">
      {complete && <span className="sr-only">{lines.map((line) => line.text).join('\n')}</span>}
      <div aria-hidden="true">
        {lines.map((line, index) => {
          const before = remaining;
          const visible = line.text.slice(0, Math.max(0, before));
          remaining -= line.text.length;
          if (line.text.length === 0) {
            return complete || before > 0 ? <div key={index} className="h-3 sm:h-4" /> : null;
          }
          if (visible.length === 0) {
            return null;
          }
          return (
            <div
              key={index}
              className={cn('whitespace-pre-wrap break-words leading-relaxed', LINE_CLASS[line.kind])}
            >
              {visible}
            </div>
          );
        })}
      </div>
    </div>
  );
}

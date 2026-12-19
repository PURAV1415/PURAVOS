import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { IS_TEST, prefersReducedMotion } from '../../utils/motion';
import { cn } from '../../utils/cn';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Stagger delay in seconds. */
  delay?: number;
  /** Direction the element travels in from. */
  from?: 'up' | 'left' | 'right' | 'none';
  as?: 'div' | 'li' | 'article' | 'section';
}

const OFFSET: Record<NonNullable<RevealProps['from']>, { x: number; y: number }> = {
  up: { x: 0, y: 22 },
  left: { x: -24, y: 0 },
  right: { x: 24, y: 0 },
  none: { x: 0, y: 0 },
};

/**
 * Scroll-triggered reveal. With reduced motion (or in tests) the content is rendered
 * statically with no transform or opacity animation.
 */
export default function Reveal({ children, className, delay = 0, from = 'up' }: RevealProps) {
  if (IS_TEST || prefersReducedMotion() || from === 'none') {
    return <div className={className}>{children}</div>;
  }
  const offset = OFFSET[from];
  return (
    <motion.div
      className={cn(className)}
      initial={{ opacity: 0, x: offset.x, y: offset.y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

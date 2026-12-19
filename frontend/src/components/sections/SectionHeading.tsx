import type { ReactNode } from 'react';
import Reveal from '../animations/Reveal';

interface SectionHeadingProps {
  index: string;
  label: string;
  title: string;
  description?: ReactNode;
}

/** Consistent section header: monospaced index/label, strong title, muted intro. */
export default function SectionHeading({ index, label, title, description }: SectionHeadingProps) {
  return (
    <Reveal className="max-w-2xl">
      <p className="section-label flex items-center gap-2">
        <span className="text-dim">{index}</span>
        <span className="h-px w-6 bg-sky-400/50" aria-hidden="true" />
        {label}
      </p>
      <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl md:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-fog">{description}</p>}
    </Reveal>
  );
}

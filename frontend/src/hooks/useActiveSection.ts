import { useEffect, useState } from 'react';

/**
 * Tracks which portfolio section is currently in view so the navbar can highlight it.
 * Uses IntersectionObserver when available and falls back to the first section id.
 */
export function useActiveSection(sectionIds: string[], enabled = true): string {
  const [active, setActive] = useState(sectionIds[0] ?? '');

  useEffect(() => {
    if (!enabled || sectionIds.length === 0) {
      return undefined;
    }
    if (typeof IntersectionObserver === 'undefined') {
      setActive(sectionIds[0]);
      return undefined;
    }

    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.id;
          if (entry.isIntersecting) {
            visible.set(id, entry.intersectionRatio);
          } else {
            visible.delete(id);
          }
        });
        // Pick the section with the largest visible ratio; keep the previous one while scrolling between sections.
        let bestId: string | null = null;
        let bestRatio = 0;
        visible.forEach((ratio, id) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        });
        if (bestId) {
          setActive(bestId);
        }
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] },
    );

    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [enabled, sectionIds]);

  return active;
}

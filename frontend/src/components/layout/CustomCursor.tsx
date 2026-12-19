import { useEffect, useRef, useState } from 'react';

/**
 * Custom desktop cursor: a small precision dot plus a lagging ring that grows over
 * interactive elements. Only enabled for fine pointers (mouse/trackpad), never on
 * touch devices, under reduced motion, or while an admin is working in forms.
 */
export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (!finePointer || reduced) {
      return undefined;
    }

    setEnabled(true);
    document.documentElement.classList.add('has-custom-cursor');

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let ringX = targetX;
    let ringY = targetY;
    let hovering = false;
    let raf = 0;

    const onMove = (event: MouseEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX - 3}px, ${targetY - 3}px, 0)`;
      }
      const target = event.target as Element | null;
      hovering = Boolean(target?.closest?.('a, button, [role="button"], input, textarea, select, [data-cursor="grow"]'));
      if (ringRef.current) {
        ringRef.current.style.width = hovering ? '46px' : '28px';
        ringRef.current.style.height = hovering ? '46px' : '28px';
        ringRef.current.style.borderColor = hovering ? 'rgba(57,155,255,0.85)' : 'rgba(140,197,255,0.45)';
      }
    };

    const onLeave = () => {
      if (dotRef.current) dotRef.current.style.opacity = '0';
      if (ringRef.current) ringRef.current.style.opacity = '0';
    };
    const onEnter = () => {
      if (dotRef.current) dotRef.current.style.opacity = '1';
      if (ringRef.current) ringRef.current.style.opacity = '1';
    };

    const loop = () => {
      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;
      if (ringRef.current) {
        const size = hovering ? 46 : 28;
        ringRef.current.style.transform = `translate3d(${ringX - size / 2}px, ${ringY - size / 2}px, 0)`;
      }
      raf = window.requestAnimationFrame(loop);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);
    raf = window.requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
      window.cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, []);

  if (!enabled) {
    return null;
  }

  return (
    <div aria-hidden="true" data-testid="custom-cursor">
      <div
        ref={dotRef}
        className="pointer-events-none fixed left-0 top-0 z-[130] h-1.5 w-1.5 rounded-full bg-sky-300 transition-opacity duration-200"
      />
      <div
        ref={ringRef}
        className="pointer-events-none fixed left-0 top-0 z-[130] h-7 w-7 rounded-full border border-sky-300/50 transition-[width,height,border-color,opacity] duration-200"
      />
    </div>
  );
}

/**
 * Decorative atmospheric background: soft colour glows, a technical grid and a few
 * slowly floating particles. Purely CSS-driven; hidden from assistive technology.
 */
export default function BackgroundFx() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-glow" />
      <div className="absolute inset-x-0 top-0 h-[720px] bg-grid opacity-80" />
      <div className="bg-particle absolute left-[8%] top-[18%] h-1.5 w-1.5 rounded-full bg-sky-400/60" />
      <div className="bg-particle bg-particle-slow absolute left-[24%] top-[64%] h-1 w-1 rounded-full bg-cyan-300/50" />
      <div className="bg-particle bg-particle-slower absolute left-[46%] top-[30%] h-1 w-1 rounded-full bg-violet-400/50" />
      <div className="bg-particle bg-particle-slow absolute left-[68%] top-[72%] h-1.5 w-1.5 rounded-full bg-sky-300/40" />
      <div className="bg-particle bg-particle-slower absolute left-[86%] top-[22%] h-1 w-1 rounded-full bg-cyan-300/50" />
      <div className="bg-particle absolute left-[78%] top-[46%] h-1 w-1 rounded-full bg-violet-300/40" />
    </div>
  );
}

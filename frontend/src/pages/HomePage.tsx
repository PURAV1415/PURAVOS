import { useCallback, useEffect, useState } from 'react';
import GlitchTransition from '../components/animations/GlitchTransition';
import Terminal from '../components/terminal/Terminal';
import BackgroundFx from '../components/layout/BackgroundFx';
import CustomCursor from '../components/layout/CustomCursor';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import OfflineBanner from '../components/layout/OfflineBanner';
import HeroSection from '../components/sections/HeroSection';
import AboutSection from '../components/sections/AboutSection';
import SkillsSection from '../components/sections/SkillsSection';
import ProjectsSection from '../components/sections/ProjectsSection';
import ExperienceSection from '../components/sections/ExperienceSection';
import ContactSection from '../components/sections/ContactSection';
import { usePortfolioData } from '../hooks/usePortfolioData';

type Stage = 'terminal' | 'glitch' | 'portfolio';

/**
 * PURAV.OS home page.
 *
 * Stage machine:
 *   terminal  → the interactive terminal boot experience
 *   glitch    → short RGB-split transition after the `enter` command
 *   portfolio → the full scrollable portfolio (Skip Intro jumps straight here)
 *
 * The terminal can be re-opened at any time from the navbar; it always restarts fresh.
 */
export default function HomePage() {
  const [stage, setStage] = useState<Stage>('terminal');
  const data = usePortfolioData();
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!data.loading) {
      setSettled(true);
    }
  }, [data.loading]);

  useEffect(() => {
    if (stage === 'portfolio') {
      window.scrollTo(0, 0);
    }
  }, [stage]);

  const enterPortfolio = useCallback(() => setStage('glitch'), []);
  const skipIntro = useCallback(() => setStage('portfolio'), []);
  const glitchDone = useCallback(() => setStage('portfolio'), []);
  const openTerminal = useCallback(() => setStage('terminal'), []);

  if (stage === 'terminal') {
    return <Terminal onEnter={enterPortfolio} onSkip={skipIntro} />;
  }

  if (stage === 'glitch') {
    return <GlitchTransition onComplete={glitchDone} />;
  }

  const showBanner = settled && data.source !== 'network';

  return (
    <div data-testid="portfolio" className="relative min-h-screen">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <BackgroundFx />
      <CustomCursor />
      <Navbar onOpenTerminal={openTerminal} />

      {showBanner && (
        <div className="fixed inset-x-0 top-16 z-40">
          <OfflineBanner source={data.source} cachedAt={data.cachedAt} onRetry={data.reload} retrying={data.loading} />
        </div>
      )}

      <main id="main-content" className={showBanner ? 'pt-14' : undefined}>
        <HeroSection
          profile={data.profile}
          projectCount={data.projects.length}
          onOpenTerminal={openTerminal}
          loading={data.loading}
        />
        <AboutSection profile={data.profile} />
        <SkillsSection skills={data.skills} loading={data.loading} />
        <ProjectsSection projects={data.projects} loading={data.loading} />
        <ExperienceSection experiences={data.experiences} achievements={data.achievements} />
        <ContactSection profile={data.profile} source={data.source} />
      </main>

      <Footer profile={data.profile} onOpenTerminal={openTerminal} />
    </div>
  );
}

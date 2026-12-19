import { useCallback, useEffect, useRef, useState } from 'react';
import { publicService, sourceOf } from '../services/publicService';
import type {
  Achievement,
  DataSource,
  Experience,
  Profile,
  Project,
  Skill,
} from '../types';
import {
  OFFLINE_ACHIEVEMENTS,
  OFFLINE_EXPERIENCES,
  OFFLINE_PROFILE,
  OFFLINE_PROJECTS,
  OFFLINE_SKILLS,
} from '../utils/offlineSnapshot';

export interface PortfolioData {
  profile: Profile;
  skills: Skill[];
  projects: Project[];
  experiences: Experience[];
  achievements: Achievement[];
  /** Worst-case origin across all sections: 'network' only if every call succeeded. */
  source: DataSource;
  cachedAt?: number;
  loading: boolean;
  reload: () => void;
}

const INITIAL = {
  profile: OFFLINE_PROFILE,
  skills: OFFLINE_SKILLS,
  projects: OFFLINE_PROJECTS,
  experiences: OFFLINE_EXPERIENCES,
  achievements: OFFLINE_ACHIEVEMENTS,
};

/**
 * Loads every public portfolio section in parallel. Live API data is preferred;
 * on failure the service falls back to a labelled localStorage cache or the bundled
 * offline snapshot, and `source` reflects that honestly.
 */
export function usePortfolioData(): PortfolioData {
  const [data, setData] = useState(INITIAL);
  const [source, setSource] = useState<DataSource>('offline');
  const [cachedAt, setCachedAt] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);

    Promise.all([
      publicService.getProfile(controller.signal),
      publicService.getSkills(controller.signal),
      publicService.getProjects(controller.signal),
      publicService.getExperiences(controller.signal),
      publicService.getAchievements(controller.signal),
    ])
      .then(([profile, skills, projects, experiences, achievements]) => {
        if (controller.signal.aborted) {
          return;
        }
        setData({
          profile: profile.data,
          skills: skills.data,
          projects: projects.data,
          experiences: experiences.data,
          achievements: achievements.data,
        });
        setSource(
          sourceOf([profile.source, skills.source, projects.source, experiences.source, achievements.source]),
        );
        const stamps = [profile, skills, projects, experiences, achievements]
          .map((entry) => entry.cachedAt)
          .filter((value): value is number => typeof value === 'number');
        setCachedAt(stamps.length > 0 ? Math.max(...stamps) : undefined);
        setLoading(false);
      })
      .catch(() => {
        // Aborted requests (unmount/reload) are expected; the next effect run owns the state.
      });

    return () => controller.abort();
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return {
    ...data,
    source,
    cachedAt,
    loading,
    reload,
  };
}

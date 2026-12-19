import { vi } from 'vitest';
import type { PublicApi } from '../services/publicService';
import type { CommandContext } from '../utils/terminalCommands';
import {
  OFFLINE_ACHIEVEMENTS,
  OFFLINE_EXPERIENCES,
  OFFLINE_PROFILE,
  OFFLINE_PROJECTS,
  OFFLINE_SKILLS,
} from '../utils/offlineSnapshot';

/** Fake direct API resolved from the offline snapshot; individual methods can be overridden per test. */
export function createFakeApi(overrides: Partial<PublicApi> = {}): CommandContext['api'] {
  const api: PublicApi = {
    getProfile: vi.fn(async () => OFFLINE_PROFILE),
    getSkills: vi.fn(async () => OFFLINE_SKILLS),
    getProjects: vi.fn(async () => OFFLINE_PROJECTS),
    getExperiences: vi.fn(async () => OFFLINE_EXPERIENCES),
    getAchievements: vi.fn(async () => OFFLINE_ACHIEVEMENTS),
    ...overrides,
  };
  return api;
}

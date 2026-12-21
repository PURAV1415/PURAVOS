import { api, isCanceled } from './api';
import { api, isCanceled } from './api';
import type {
  Achievement,
  ContactPayload,
  DataSource,
  Experience,
  Profile,
  Project,
  Skill,
  Sourced,
} from '../types';
import {
  OFFLINE_ACHIEVEMENTS,
  OFFLINE_EXPERIENCES,
  OFFLINE_PROFILE,
  OFFLINE_PROJECTS,
  OFFLINE_SKILLS,
} from '../utils/offlineSnapshot';

// Embedded data for static deployment
import profileData from '../data/profile.json';
import skillsData from '../data/skills.json';
import projectsData from '../data/projects.json';
import experiencesData from '../data/experiences.json';
import achievementsData from '../data/achievements.json';

const CACHE_PREFIX = 'purav-os:cache:v1:';


interface CacheEnvelope<T> {
  data: T;
  cachedAt: number;
}

function readCache<T>(key: string): CacheEnvelope<T> | null {
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (parsed && typeof parsed === 'object' && 'data' in parsed && typeof parsed.cachedAt === 'number') {
      return parsed;
    }
  } catch {
    // Corrupt or unavailable storage (private mode, quota, ...) — ignore.
  }
  return null;
}

function writeCache<T>(key: string, data: T): void {
  try {
    const envelope: CacheEnvelope<T> = { data, cachedAt: Date.now() };
    window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(envelope));
  } catch {
    // Storage may be full or disabled; caching is best-effort only.
  }
}

/** Clears all cached public API responses (used by tests and the retry action). */
export function clearPublicCache(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(CACHE_PREFIX)) {
        keys.push(key);
      }
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // ignore
  }
}

const isProfile = (value: unknown): value is Profile =>
  typeof value === 'object' && value !== null && typeof (value as Profile).name === 'string';

const isArrayOf = <T,>(value: unknown): value is T[] => Array.isArray(value);

async function fetchWithFallback<T>(
  key: string,
  path: string,
  validate: (value: unknown) => value is T,
  fallback: T,
  signal?: AbortSignal,
): Promise<Sourced<T>> {
  try {
    const response = await api.get<T>(path, { signal });
    if (validate(response.data)) {
      writeCache(key, response.data);
      return { data: response.data, source: 'network' };
    }
    throw new Error(`Unexpected response shape for ${path}`);
  } catch (error) {
    if (isCanceled(error)) {
      throw error;
    }
    // Never fake a successful API response: cached data is labelled "cache",
    // and the bundled snapshot is labelled "offline".
    const cached = readCache<T>(key);
    if (cached && validate(cached.data)) {
      return { data: cached.data, source: 'cache', cachedAt: cached.cachedAt };
    }
    return { data: fallback, source: 'offline' };
  }
}

/**
 * Direct (non-fallback) calls used by the terminal so it can show an honest
 * "service unavailable" message when the backend cannot be reached.
 */
const rawApi = {
  getProfile: async (): Promise<Profile> => {
    const response = await api.get<Profile>('/profile');
    writeCache('profile', response.data);
    return response.data;
  },
  getSkills: async (): Promise<Skill[]> => {
    const response = await api.get<Skill[]>('/skills');
    writeCache('skills', response.data);
    return response.data;
  },
  getProjects: async (): Promise<Project[]> => {
    const response = await api.get<Project[]>('/projects');
    writeCache('projects', response.data);
    return response.data;
  },
  getExperiences: async (): Promise<Experience[]> => {
    const response = await api.get<Experience[]>('/experience');
    writeCache('experiences', response.data);
    return response.data;
  },
  getAchievements: async (): Promise<Achievement[]> => {
    const response = await api.get<Achievement[]>('/achievements');
    writeCache('achievements', response.data);
    return response.data;
  },
};

export type PublicApi = typeof rawApi;

/** Direct (non-fallback) API used by the terminal so failures can be reported honestly. */
export const publicApiDirect: PublicApi = rawApi;

/** Public portfolio API: live data when possible, cached data or the labelled offline snapshot on failure. */
export const publicService = {
  ...rawApi,
  getProfile: (signal?: AbortSignal): Promise<Sourced<Profile>> =>
    fetchWithFallback('profile', '/profile', isProfile, profileData, signal),
  getSkills: (signal?: AbortSignal): Promise<Sourced<Skill[]>> =>
    fetchWithFallback('skills', '/skills', isArrayOf<Skill>, skillsData, signal),
  getProjects: (signal?: AbortSignal): Promise<Sourced<Project[]>> =>
    fetchWithFallback('projects', '/projects', isArrayOf<Project>, projectsData, signal),
  getExperiences: (signal?: AbortSignal): Promise<Sourced<Experience[]>> =>
    fetchWithFallback('experiences', '/experience', isArrayOf<Experience>, experiencesData, signal),
  getAchievements: (signal?: AbortSignal): Promise<Sourced<Achievement[]>> =>
    fetchWithFallback('achievements', '/achievements', isArrayOf<Achievement>, achievementsData, signal),
  submitContact: async (payload: ContactPayload): Promise<string> => {
    // For static deployment, we use Formspree to handle contact form submissions.
    // Replace 'YOUR_FORMSPREE_FORM_ID' with your actual Formspree form ID.
    const FORMSPREE_ENDPOINT = 'https://formspree.io/f/YOUR_FORMSPREE_FORM_ID';
    
    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error('Failed to send message. Please try again later.');
      }

      return 'Message sent successfully!';
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Failed to send message.');
    }
  },
};

/** Describes where a piece of public content came from (used by banners). */
export function sourceOf(sources: DataSource[]): DataSource {
  if (sources.includes('offline')) {
    return 'offline';
  }
  if (sources.includes('cache')) {
    return 'cache';
  }
  return 'network';
}

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { clearPublicCache, publicService, sourceOf } from './publicService';
import { OFFLINE_PROFILE, OFFLINE_PROJECTS, OFFLINE_SKILLS } from '../utils/offlineSnapshot';

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn() },
  isCanceled: (error: unknown) => error instanceof Error && error.name === 'CanceledError',
}));

const mockedGet = vi.mocked(api.get);
const mockedPost = vi.mocked(api.post);

describe('publicService data sourcing', () => {
  beforeEach(() => {
    clearPublicCache();
    mockedGet.mockReset();
    mockedPost.mockReset();
  });

  it('returns live data and caches it when the API responds', async () => {
    mockedGet.mockResolvedValueOnce({ data: OFFLINE_PROFILE });

    const result = await publicService.getProfile();

    expect(result).toEqual({ data: OFFLINE_PROFILE, source: 'network' });
    expect(mockedGet).toHaveBeenCalledWith('/profile', { signal: undefined });
    expect(Object.keys(window.localStorage).some((key) => key.startsWith('purav-os:cache:v1:profile'))).toBe(true);
  });

  it('falls back to the cached response, clearly labelled, when the API later fails', async () => {
    mockedGet.mockResolvedValueOnce({ data: OFFLINE_SKILLS });
    await publicService.getSkills();

    mockedGet.mockRejectedValueOnce(new Error('Network Error'));
    const result = await publicService.getSkills();

    expect(result.source).toBe('cache');
    expect(result.data).toEqual(OFFLINE_SKILLS);
    expect(typeof result.cachedAt).toBe('number');
    expect(result.cachedAt).toBeGreaterThan(0);
  });

  it('returns the bundled offline snapshot, labelled offline, when there is no cache', async () => {
    mockedGet.mockRejectedValue(new Error('Network Error'));

    const result = await publicService.getProjects();

    expect(result.source).toBe('offline');
    expect(result.cachedAt).toBeUndefined();
    expect(result.data).toEqual(OFFLINE_PROJECTS);
  });

  it('rethrows aborted requests instead of substituting fallback data', async () => {
    const aborted = new Error('canceled');
    aborted.name = 'CanceledError';
    mockedGet.mockRejectedValueOnce(aborted);

    await expect(publicService.getProjects()).rejects.toThrow('canceled');
  });

  it('does not trust malformed API payloads and falls back honestly', async () => {
    mockedGet.mockResolvedValueOnce({ data: { unexpected: true } });

    const result = await publicService.getProfile();

    expect(result.source).toBe('offline');
    expect(result.data).toEqual(OFFLINE_PROFILE);
  });

  it('submits contact messages through POST /contact and returns the server message', async () => {
    mockedPost.mockResolvedValueOnce({ data: { message: 'Thanks! Your message has been sent.' } });

    const message = await publicService.submitContact({
      name: 'Ada',
      email: 'ada@example.com',
      subject: 'Hello',
      message: 'A valid message body.',
    });

    expect(message).toBe('Thanks! Your message has been sent.');
    expect(mockedPost).toHaveBeenCalledWith('/contact', {
      name: 'Ada',
      email: 'ada@example.com',
      subject: 'Hello',
      message: 'A valid message body.',
    });
  });

  it('reports the worst data source across sections', () => {
    expect(sourceOf(['network', 'network'])).toBe('network');
    expect(sourceOf(['network', 'cache'])).toBe('cache');
    expect(sourceOf(['cache', 'offline'])).toBe('offline');
  });
});

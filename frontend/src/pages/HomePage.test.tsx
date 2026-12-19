import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HomePage from './HomePage';
import { publicService } from '../services/publicService';
import {
  OFFLINE_ACHIEVEMENTS,
  OFFLINE_EXPERIENCES,
  OFFLINE_PROFILE,
  OFFLINE_PROJECTS,
  OFFLINE_SKILLS,
} from '../utils/offlineSnapshot';
import { renderWithRouter } from '../test/utils';

vi.mock('../services/publicService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/publicService')>();
  const snapshot = await import('../utils/offlineSnapshot');
  const direct = {
    getProfile: vi.fn(async () => snapshot.OFFLINE_PROFILE),
    getSkills: vi.fn(async () => snapshot.OFFLINE_SKILLS),
    getProjects: vi.fn(async () => snapshot.OFFLINE_PROJECTS),
    getExperiences: vi.fn(async () => snapshot.OFFLINE_EXPERIENCES),
    getAchievements: vi.fn(async () => snapshot.OFFLINE_ACHIEVEMENTS),
  };
  return {
    ...actual,
    publicApiDirect: direct,
    publicService: {
      getProfile: vi.fn(async () => ({ data: snapshot.OFFLINE_PROFILE, source: 'network' })),
      getSkills: vi.fn(async () => ({ data: snapshot.OFFLINE_SKILLS, source: 'network' })),
      getProjects: vi.fn(async () => ({ data: snapshot.OFFLINE_PROJECTS, source: 'network' })),
      getExperiences: vi.fn(async () => ({ data: snapshot.OFFLINE_EXPERIENCES, source: 'network' })),
      getAchievements: vi.fn(async () => ({ data: snapshot.OFFLINE_ACHIEVEMENTS, source: 'network' })),
      submitContact: vi.fn(async () => 'Thanks! Your message has been sent.'),
    },
  };
});

const mockedService = vi.mocked(publicService, true);

function resetService() {
  mockedService.getProfile.mockResolvedValue({ data: OFFLINE_PROFILE, source: 'network' });
  mockedService.getSkills.mockResolvedValue({ data: OFFLINE_SKILLS, source: 'network' });
  mockedService.getProjects.mockResolvedValue({ data: OFFLINE_PROJECTS, source: 'network' });
  mockedService.getExperiences.mockResolvedValue({ data: OFFLINE_EXPERIENCES, source: 'network' });
  mockedService.getAchievements.mockResolvedValue({ data: OFFLINE_ACHIEVEMENTS, source: 'network' });
}

async function enterPortfolioWithEnterCommand(user: ReturnType<typeof userEvent.setup>) {
  const input = screen.getByTestId('terminal-input');
  await user.click(input);
  await user.type(input, 'enter{Enter}');
}

describe('HomePage', () => {
  beforeEach(() => {
    resetService();
    mockedService.submitContact.mockResolvedValue('Thanks! Your message has been sent.');
  });

  it('starts at the terminal and enters the portfolio through the glitch transition', async () => {
    const user = userEvent.setup();
    renderWithRouter(<HomePage />);

    expect(screen.getByTestId('terminal')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Enter Portfolio/i }));

    expect(await screen.findByTestId('glitch-transition')).toHaveAttribute('aria-label', 'Entering portfolio');
    expect(await screen.findByTestId('portfolio')).toBeInTheDocument();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Purav M Asher');
    const cards = screen.getAllByTestId('project-card');
    expect(cards).toHaveLength(5);
    expect(cards[0]).toHaveAttribute('data-slug', 'syllabusace');
    expect(cards[4]).toHaveAttribute('data-slug', 'preeminent');
    expect(screen.queryByTestId('offline-banner')).not.toBeInTheDocument();
    expect(screen.queryByTestId('terminal')).not.toBeInTheDocument();
  });

  it('enters the portfolio when the visitor types the enter command', async () => {
    const user = userEvent.setup();
    renderWithRouter(<HomePage />);

    await enterPortfolioWithEnterCommand(user);

    expect(await screen.findByTestId('portfolio')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId('glitch-transition')).not.toBeInTheDocument());
  });

  it('skips the intro and the glitch entirely with Skip Intro', async () => {
    const user = userEvent.setup();
    renderWithRouter(<HomePage />);

    await user.click(screen.getByRole('button', { name: /Skip Intro/i }));

    expect(await screen.findByTestId('portfolio')).toBeInTheDocument();
    expect(screen.queryByTestId('glitch-transition')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Things I've built and shipped/i })).toBeInTheDocument();
  });

  it('lets visitors re-open the terminal from the portfolio', async () => {
    const user = userEvent.setup();
    renderWithRouter(<HomePage />);
    await user.click(screen.getByRole('button', { name: /Skip Intro/i }));
    await screen.findByTestId('portfolio');

    await user.click(screen.getByRole('button', { name: 'Open the interactive terminal' }));

    expect(await screen.findByTestId('terminal')).toBeInTheDocument();
    expect(screen.queryByTestId('portfolio')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Skip Intro/i }));
    expect(await screen.findByTestId('portfolio')).toBeInTheDocument();
  });

  it('labels bundled fallback content as an offline snapshot and retries live data', async () => {
    mockedService.getProjects.mockResolvedValueOnce({ data: OFFLINE_PROJECTS, source: 'offline' });
    const user = userEvent.setup();
    renderWithRouter(<HomePage />);

    await user.click(screen.getByRole('button', { name: /Skip Intro/i }));
    await screen.findByTestId('portfolio');

    const banner = await screen.findByTestId('offline-banner');
    expect(banner).toHaveTextContent('Offline snapshot — live service unreachable.');
    expect(banner).toHaveTextContent('bundled reference content, not live API data');
    expect(screen.getByText(/The live service is currently unreachable, so sending may fail/)).toBeInTheDocument();

    const callsBefore = mockedService.getProjects.mock.calls.length;
    await user.click(within(banner).getByRole('button', { name: /Retry live data/i }));

    await waitFor(() => expect(mockedService.getProjects.mock.calls.length).toBeGreaterThan(callsBefore));
    await waitFor(() => expect(screen.queryByTestId('offline-banner')).not.toBeInTheDocument());
  });

  it('labels cached data with its timestamp when the live service is unreachable', async () => {
    const cachedAt = new Date('2026-12-19T10:00:00Z').getTime();
    mockedService.getProfile.mockResolvedValueOnce({ data: OFFLINE_PROFILE, source: 'cache', cachedAt });
    const user = userEvent.setup();
    renderWithRouter(<HomePage />);

    await user.click(screen.getByRole('button', { name: /Skip Intro/i }));
    const banner = await screen.findByTestId('offline-banner');
    expect(banner).toHaveTextContent('Cached data — live service unreachable.');
    expect(banner).toHaveTextContent('This may be out of date.');
    expect(banner.textContent).toMatch(/Showing the last successful API response from/);
  });
});

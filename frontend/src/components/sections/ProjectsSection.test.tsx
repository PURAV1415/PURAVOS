import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import ProjectsSection from './ProjectsSection';
import { OFFLINE_PROJECTS } from '../../utils/offlineSnapshot';
import { SYLLABUS_ACE_HIGHLIGHTS } from '../../utils/offlineSnapshot';
import type { Project } from '../../types';

describe('ProjectsSection', () => {
  it('renders the featured SyllabusAce card first, followed by the remaining projects with PREEMINENT last', () => {
    render(<ProjectsSection projects={OFFLINE_PROJECTS} />);

    const cards = screen.getAllByTestId('project-card');
    expect(cards).toHaveLength(5);
    expect(cards.map((card) => card.getAttribute('data-slug'))).toEqual([
      'syllabusace',
      'semantic-plagiarism-detection-agent',
      'argumentor-ai',
      'event-management-system',
      'preeminent',
    ]);
    expect(cards[4]).toHaveTextContent('PREEMINENT');
  });

  it('shows only the verified SyllabusAce highlights on the featured card', () => {
    render(<ProjectsSection projects={OFFLINE_PROJECTS} />);
    const featured = screen.getAllByTestId('project-card')[0];

    expect(within(featured).getByRole('heading', { name: 'SyllabusAce' })).toBeInTheDocument();
    expect(within(featured).getByText('Featured Project')).toBeInTheDocument();
    const highlights = within(featured).getByRole('list', { name: /Verified highlights of SyllabusAce/i });
    for (const highlight of SYLLABUS_ACE_HIGHLIGHTS) {
      expect(within(highlights).getByText(highlight)).toBeInTheDocument();
    }
    // Known facts only — no invented metrics or dates.
    expect(highlights.textContent).toContain('~10–15 active users');
    expect(featured.textContent).not.toMatch(/users?\s*[:=]?\s*\d{3,}/i);
  });

  it('does not attach SyllabusAce highlights to any other project', () => {
    render(<ProjectsSection projects={OFFLINE_PROJECTS} />);
    const other = screen.getAllByTestId('project-card')[1];
    expect(within(other).queryByRole('list', { name: /Verified highlights of SyllabusAce/i })).not.toBeInTheDocument();
    expect(other.textContent).not.toContain('First hackathon-winning project');
  });

  it('renders the seeded project content, technologies and real links without leftover placeholders', () => {
    render(<ProjectsSection projects={OFFLINE_PROJECTS} />);
    const cards = screen.getAllByTestId('project-card');

    // Every seeded project has a real short description and technology chips.
    for (const card of cards) {
      expect(card.textContent).not.toContain('Editable placeholder');
      expect(within(card).getByRole('list', { name: 'Technologies' }).children.length).toBeGreaterThan(0);
    }

    // Featured SyllabusAce carries its verified links and stack.
    const featured = cards[0];
    const featuredLinks = within(featured).getAllByRole('link');
    expect(featuredLinks.map((link) => link.getAttribute('href'))).toEqual([
      'https://github.com/PURAV1415/SyallabusAce',
      'https://syallabyus-ace.vercel.app/',
    ]);
    expect(within(featured).getByRole('list', { name: 'Technologies' })).toHaveTextContent('Next.js');
    expect(within(featured).getByRole('list', { name: 'Technologies' })).toHaveTextContent('Gemini API');
    expect(within(featured).queryByTestId('link-not-added')).not.toBeInTheDocument();

    // PREEMINENT is pinned last and carries its own real links.
    const preeminent = cards[4];
    expect(preeminent.textContent).toContain('PREEMINENT');
    expect(within(preeminent).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      'https://github.com/PURAV1415/PREEMINENT',
      'https://preeminent-drab.vercel.app',
    ]);

    // Semantic Plagiarism Detection Agent has no public repo or demo link yet.
    const semantic = cards[1];
    expect(within(semantic).getAllByTestId('link-not-added').map((node) => node.textContent)).toEqual([
      'GitHub not added yet',
      'Live demo not added yet',
    ]);
    expect(within(semantic).queryByRole('link')).not.toBeInTheDocument();
    expect(semantic.textContent).toContain('Python');
    expect(semantic.textContent).toContain('Ollama');
  });

  it('marks placeholder descriptions clearly and never invents missing links', () => {
    const draft: Project = {
      ...OFFLINE_PROJECTS[4],
      shortDescription: 'Editable placeholder — add a short description for PREEMINENT.',
      githubUrl: null,
      demoUrl: null,
    };
    render(<ProjectsSection projects={[...OFFLINE_PROJECTS.slice(0, 4), draft]} />);
    const preeminent = screen.getAllByTestId('project-card')[4];

    expect(preeminent.textContent).toContain('Editable placeholder — add a short description for PREEMINENT.');
    const missing = within(preeminent).getAllByTestId('link-not-added');
    expect(missing.map((node) => node.textContent)).toEqual(['GitHub not added yet', 'Live demo not added yet']);
    expect(within(preeminent).queryByRole('link')).not.toBeInTheDocument();
  });

  it('renders real links only when URLs are present', () => {
    const withLinks: Project = {
      ...OFFLINE_PROJECTS[1],
      githubUrl: 'https://github.com/PURAV1415/example',
      demoUrl: 'https://example.com/demo',
    };
    render(<ProjectsSection projects={[OFFLINE_PROJECTS[0], withLinks]} />);

    const card = screen.getAllByTestId('project-card')[1];
    const links = within(card).getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('href', 'https://github.com/PURAV1415/example');
    expect(links[0]).toHaveAttribute('target', '_blank');
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer');
    expect(links[1]).toHaveAttribute('href', 'https://example.com/demo');
    expect(within(card).getAllByRole('listitem').map((item) => item.textContent)).toEqual(
      expect.arrayContaining(['Python', 'NLP', 'Ollama', 'Qwen', 'Semantic Analysis']),
    );
    expect(within(card).queryByTestId('link-not-added')).not.toBeInTheDocument();
  });

  it('expands and collapses project details', async () => {
    const user = userEvent.setup();
    render(<ProjectsSection projects={OFFLINE_PROJECTS} />);
    const featured = screen.getAllByTestId('project-card')[0];

    const toggle = within(featured).getByRole('button', { name: /View details/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(within(featured).queryByTestId('project-details')).not.toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const details = within(featured).getByTestId('project-details');
    expect(details).toHaveTextContent('Problem');
    expect(details).toHaveTextContent('My contribution');
    expect(details).toHaveTextContent('Overview');
    expect(details).toHaveTextContent('Led the project development');
    expect(details).toHaveTextContent('first hackathon-winning project and my first deployed application');
    expect(details).toHaveTextContent('approximately 10–15 active users');

    await user.click(within(featured).getByRole('button', { name: /Hide details/i }));
    expect(within(featured).queryByTestId('project-details')).not.toBeInTheDocument();
  });

  it('shows a loading skeleton while projects are being fetched', () => {
    render(<ProjectsSection projects={[]} loading />);
    expect(screen.getByTestId('projects-loading')).toBeInTheDocument();
    expect(screen.queryByTestId('project-card')).not.toBeInTheDocument();
  });

  it('shows an empty state when there are no projects', () => {
    render(<ProjectsSection projects={[]} />);
    expect(screen.getByText('No projects have been published yet.')).toBeInTheDocument();
  });
});

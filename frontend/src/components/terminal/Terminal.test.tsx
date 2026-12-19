import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Terminal from './Terminal';
import { createTerminalContext } from '../../utils/terminalCommands';
import { createFakeApi } from '../../test/fakeApi';

/**
 * Command output blocks render a screen-reader-only copy of the complete text plus the
 * visible, progressively typed lines. Queries therefore ignore the `.sr-only` copy so
 * every visible line is matched exactly once.
 */
const outputOptions = { ignore: '.sr-only' } as const;
const findOutput = (matcher: string | RegExp) => screen.findByText(matcher, outputOptions);
const queryOutput = (matcher: string | RegExp) => screen.queryByText(matcher, outputOptions);

function setup(overrides: { api?: ReturnType<typeof createFakeApi>; onEnter?: () => void; onSkip?: () => void } = {}) {
  const onEnter = overrides.onEnter ?? vi.fn();
  const onSkip = overrides.onSkip ?? vi.fn();
  const api = overrides.api ?? createFakeApi();
  const user = userEvent.setup();
  render(<Terminal onEnter={onEnter} onSkip={onSkip} context={createTerminalContext(api)} />);
  const input = screen.getByTestId('terminal-input');
  return { user, input, onEnter, onSkip, api };
}

async function run(user: ReturnType<typeof userEvent.setup>, input: HTMLElement, command: string) {
  await user.click(input);
  await user.type(input, `${command}{Enter}`);
}

describe('Terminal', () => {
  it('shows the boot sequence, welcome message and an accessible prompt when reduced motion is preferred', () => {
    setup();
    expect(screen.getByText('[ OK ] Initializing PURAV.OS')).toBeInTheDocument();
    expect(screen.getByText('[ OK ] System ready')).toBeInTheDocument();
    expect(screen.getByText("HELLO, I'M PURAV.")).toBeInTheDocument();
    expect(screen.getByTestId('terminal-input')).toHaveFocus();
    expect(screen.getByRole('log', { name: 'Terminal output' })).toBeInTheDocument();
  });

  it('provides Skip Intro and Enter Portfolio fallbacks', async () => {
    const { user, onSkip, onEnter } = setup();
    await user.click(screen.getByRole('button', { name: /Skip Intro/i }));
    expect(onSkip).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: /Enter Portfolio/i }));
    expect(onEnter).toHaveBeenCalledTimes(1);
  });

  it('runs help and echoes the command in the transcript', async () => {
    const { user, input } = setup();
    await run(user, input, 'help');
    expect(await findOutput('AVAILABLE COMMANDS')).toBeInTheDocument();
    expect(await findOutput(/whoami\s+Concise introduction/)).toBeInTheDocument();
    expect(await findOutput(/projects\s+View projects/)).toBeInTheDocument();
    expect(await findOutput(/Commands are case-insensitive/)).toBeInTheDocument();
    expect(screen.getByText('visitor@purav:~$ help')).toBeInTheDocument();
    expect(input).toHaveValue('');
  });

  it('treats commands case-insensitively and loads content from the API', async () => {
    const { user, input, api } = setup();
    await run(user, input, 'WHOAMI');
    expect(await findOutput('Purav M Asher')).toBeInTheDocument();
    expect(await findOutput(/Computer Science Engineering Student/)).toBeInTheDocument();
    expect(api.getProfile).toHaveBeenCalledTimes(1);

    await run(user, input, 'Projects');
    expect(await findOutput('PROJECTS (5)')).toBeInTheDocument();
    expect(await findOutput(/1\. SyllabusAce\s+\[FEATURED\]/)).toBeInTheDocument();
    expect(await findOutput('5. PREEMINENT')).toBeInTheDocument();
  });

  it('reports unknown commands with a helpful hint', async () => {
    const { user, input } = setup();
    await run(user, input, 'launch-rocket');
    expect(
      await findOutput(/command not found: launch-rocket\. Type 'help' to see available commands\./),
    ).toBeInTheDocument();
  });

  it('shows a friendly warning when the backend is down and keeps local commands working', async () => {
    const api = createFakeApi({ getProjects: vi.fn().mockRejectedValue(new Error('Network Error')) });
    const { user, input } = setup({ api });

    await run(user, input, 'projects');
    expect(await findOutput(/Service unavailable/)).toBeInTheDocument();
    expect(await findOutput(/Local commands still work: help, date, clear, enter/)).toBeInTheDocument();
    // No fabricated project data is shown.
    expect(queryOutput('PROJECTS (5)')).not.toBeInTheDocument();

    // The prompt unlocks again and local commands still work.
    await run(user, input, 'help');
    expect(await findOutput('AVAILABLE COMMANDS')).toBeInTheDocument();

    // A later attempt retries the API.
    await run(user, input, 'projects');
    await waitFor(() => expect(api.getProjects).toHaveBeenCalledTimes(2));
  });

  it('navigates command history with ArrowUp and ArrowDown', async () => {
    const { user, input } = setup();
    await run(user, input, 'help');
    expect(await findOutput('AVAILABLE COMMANDS')).toBeInTheDocument();
    await run(user, input, 'date');
    await waitFor(() => expect(screen.getByTestId('terminal-history-count')).toHaveTextContent('2'));

    await user.click(input);
    await user.keyboard('{ArrowUp}');
    expect(input).toHaveValue('date');
    await user.keyboard('{ArrowUp}');
    expect(input).toHaveValue('help');
    await user.keyboard('{ArrowUp}'); // already at the oldest entry — stays there
    expect(input).toHaveValue('help');
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveValue('date');
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveValue('');
    await user.keyboard('{ArrowDown}'); // nothing to go forward to
    expect(input).toHaveValue('');
  });

  it('autocompletes a unique prefix on Tab and lists ambiguous matches', async () => {
    const { user, input } = setup();
    await user.click(input);
    await user.type(input, 'pro');
    await user.keyboard('{Tab}');
    expect(input).toHaveValue('projects ');

    await user.clear(input);
    await user.type(input, 'C');
    await user.keyboard('{Tab}');
    // "clear" and "contact" both match: input is unchanged and the options are listed.
    expect(input).toHaveValue('C');
    expect(await findOutput(/clear\s+contact/)).toBeInTheDocument();
  });

  it('clears the screen with the clear command', async () => {
    const { user, input } = setup();
    await run(user, input, 'help');
    expect(await findOutput('AVAILABLE COMMANDS')).toBeInTheDocument();
    await run(user, input, 'clear');
    await waitFor(() => expect(queryOutput('AVAILABLE COMMANDS')).not.toBeInTheDocument());
    expect(screen.queryByText('[ OK ] System ready')).not.toBeInTheDocument();
    expect(screen.getByTestId('terminal-input')).toBeInTheDocument();
  });

  it('prints the current date', async () => {
    const { user, input } = setup();
    const year = String(new Date().getFullYear());
    await run(user, input, 'date');
    expect(screen.getByText(/visitor@purav:~\$ date/)).toBeInTheDocument();
    // The output line is the full Date#toString() value, e.g. "Sat Dec 19 2026 17:30:00 GMT+0530 (...)".
    expect(await findOutput(new RegExp(`\\b${year}\\b.*\\b\\d{2}:\\d{2}:\\d{2}\\b`))).toBeInTheDocument();
  });

  it('enters the portfolio through the enter command', async () => {
    const { user, input, onEnter } = setup();
    await run(user, input, 'ENTER');
    await waitFor(() => expect(onEnter).toHaveBeenCalledTimes(1));
    expect(await findOutput('Launching PURAV.OS portfolio...')).toBeInTheDocument();
  });
});

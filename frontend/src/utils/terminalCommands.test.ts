import { describe, expect, it, vi } from 'vitest';
import {
  COMMAND_NAMES,
  COMMANDS,
  createTerminalContext,
  getCompletions,
  parseCommand,
} from './terminalCommands';
import type { PublicApi } from '../services/publicService';
import { OFFLINE_PROJECTS } from './offlineSnapshot';
import { createFakeApi } from '../test/fakeApi';

const text = (lines: Array<{ text: string }>) => lines.map((line) => line.text).join('\n');

describe('terminal command catalogue', () => {
  it('exposes exactly the required commands', () => {
    expect(COMMAND_NAMES).toEqual([
      'about',
      'clear',
      'contact',
      'date',
      'enter',
      'experience',
      'help',
      'projects',
      'skills',
      'socials',
      'whoami',
    ]);
  });

  it('parses commands case-insensitively and trims arguments', () => {
    expect(parseCommand('  WHOAMI  ')).toEqual({ name: 'whoami', args: [] });
    expect(parseCommand('Projects extra args')).toEqual({ name: 'projects', args: ['extra', 'args'] });
    expect(parseCommand('   ')).toEqual({ name: '', args: [] });
  });

  it('offers prefix completions regardless of case', () => {
    expect(getCompletions('HE')).toEqual(['help']);
    expect(getCompletions('pro')).toEqual(['projects']);
    expect(getCompletions('c')).toEqual(['clear', 'contact']);
    expect(getCompletions('zzz')).toEqual([]);
    expect(getCompletions('  ')).toEqual([]);
  });
});

describe('terminal commands', () => {
  const context = () => createTerminalContext(createFakeApi(), () => new Date('2026-12-19T10:00:00Z'));

  it('help lists every available command', async () => {
    const outcome = await COMMANDS.help.execute([], context());
    const output = text(outcome.lines);
    for (const name of COMMAND_NAMES) {
      expect(output).toContain(name);
    }
  });

  it('whoami shows the profile summary from the API', async () => {
    const outcome = await COMMANDS.whoami.execute([], context());
    const output = text(outcome.lines);
    expect(output).toContain('Purav M Asher');
    expect(output).toContain('Computer Science Engineering Student | Developer | Explorer | Problem Solver');
    expect(output).toContain(
      'Hyderabad Institute of Technology and Management (HITAM) · Hyderabad, India',
    );
    expect(output).toContain('Passionate to learn new things');
  });

  it('about prints every paragraph of the about text', async () => {
    const outcome = await COMMANDS.about.execute([], context());
    const output = text(outcome.lines).replace(/\s+/g, ' ');
    expect(output).toContain('ABOUT ME');
    expect(output).toContain('Contra and GTA Vice City');
    expect(output).toContain('simplify everyday tasks and solve practical problems');
    expect(output).not.toContain('Editable placeholder');
  });

  it('skills groups skills by category', async () => {
    const outcome = await COMMANDS.skills.execute([], context());
    const output = text(outcome.lines);
    expect(output).toContain('Programming');
    expect(output).toContain('Frontend');
    expect(output).toContain('Backend');
    expect(output).toContain('Tools & Platforms');
    expect(output).toContain('Spring Boot');
    expect(output).toContain('12 skills across 4 categories.');
  });

  it('projects lists all projects in order, flags the featured one and marks missing links honestly', async () => {
    const outcome = await COMMANDS.projects.execute([], context());
    const output = text(outcome.lines);
    expect(output).toContain('PROJECTS (5)');
    expect(output).toContain('1. SyllabusAce  [FEATURED]');
    expect(output).toContain('5. PREEMINENT');
    // Only the featured project carries the marker.
    expect(output.match(/\[FEATURED\]/g)).toHaveLength(1);
    // Missing links are omitted rather than printed as "null".
    expect(output).not.toContain('GitHub: null');
    expect(output).not.toContain('Live:   null');
    expect(output.indexOf('SyllabusAce')).toBeLessThan(output.indexOf('PREEMINENT'));
  });

  it('experience combines leadership, training and achievements', async () => {
    const outcome = await COMMANDS.experience.execute([], context());
    const output = text(outcome.lines);
    expect(output).toContain('LEADERSHIP & TRAINING');
    expect(output).toContain('NSS Vice President');
    expect(output).toContain('ACHIEVEMENTS');
    expect(output).toContain('3rd Prize – Frost AI');
  });

  it('socials and contact print links from the profile', async () => {
    const socials = text((await COMMANDS.socials.execute([], context())).lines);
    expect(socials).toContain('https://github.com/PURAV1415');
    expect(socials).toContain('linkedin.com/in/purav-m-asher');

    const contact = text((await COMMANDS.contact.execute([], context())).lines);
    expect(contact).toContain('puravasher1415@gmail.com');
  });

  it('clear requests a cleared screen, date prints the injected clock', async () => {
    expect(COMMANDS.clear.execute([], context())).toEqual({ lines: [], clear: true });
    const date = await COMMANDS.date.execute([], context());
    expect(text(date.lines)).toContain('2026');
  });

  it('enter requests portfolio entry', async () => {
    const outcome = await COMMANDS.enter.execute([], context());
    expect(outcome.enter).toBe(true);
  });

  it('propagates API failures instead of inventing data, and retries on the next call', async () => {
    const getProjects = vi
      .fn<PublicApi['getProjects']>()
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce(OFFLINE_PROJECTS);
    const ctx = createTerminalContext(createFakeApi({ getProjects }));

    await expect(COMMANDS.projects.execute([], ctx)).rejects.toThrow('Network Error');
    const retry = await COMMANDS.projects.execute([], ctx);
    expect(text(retry.lines)).toContain('PROJECTS (5)');
    expect(getProjects).toHaveBeenCalledTimes(2);
  });

  it('memoizes successful API reads within a terminal session', async () => {
    const api = createFakeApi();
    const ctx = createTerminalContext(api);
    await COMMANDS.whoami.execute([], ctx);
    await COMMANDS.socials.execute([], ctx);
    expect(api.getProfile).toHaveBeenCalledTimes(1);
  });
});

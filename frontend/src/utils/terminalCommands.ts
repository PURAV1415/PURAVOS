import type { OutputLine } from '../types';
import type { PublicApi } from '../services/publicService';
import { groupSkills, wrapText } from './format';

export interface CommandContext {
  /** Direct API access (no silent fallback) so failures can be reported honestly. */
  api: Pick<PublicApi, 'getProfile' | 'getSkills' | 'getProjects' | 'getExperiences' | 'getAchievements'>;
  now: () => Date;
}

export interface CommandOutcome {
  lines: OutputLine[];
  clear?: boolean;
  enter?: boolean;
}

export interface CommandDefinition {
  name: string;
  description: string;
  /** True when the command needs the backend API to produce its output. */
  apiDependent?: boolean;
  execute: (args: string[], context: CommandContext) => Promise<CommandOutcome> | CommandOutcome;
}

/** Creates a command context whose API reads are memoized for the terminal session. */
export function createTerminalContext(api: CommandContext['api'], now: () => Date = () => new Date()): CommandContext {
  const cache = new Map<string, Promise<unknown>>();
  const memo = <T,>(key: string, loader: () => Promise<T>): (() => Promise<T>) => () => {
    if (!cache.has(key)) {
      const promise = loader().catch((error: unknown) => {
        // Do not cache failures: the next command retries the API.
        cache.delete(key);
        throw error;
      });
      cache.set(key, promise);
    }
    return cache.get(key) as Promise<T>;
  };

  return {
    api: {
      getProfile: memo('profile', api.getProfile),
      getSkills: memo('skills', api.getSkills),
      getProjects: memo('projects', api.getProjects),
      getExperiences: memo('experiences', api.getExperiences),
      getAchievements: memo('achievements', api.getAchievements),
    },
    now,
  };
}

const BLANK: OutputLine = { kind: 'output', text: '' };

function blankLine(): OutputLine {
  return { ...BLANK };
}

const help: CommandDefinition = {
  name: 'help',
  description: 'Show this list of commands',
  execute: () => {
    const width = Math.max(...COMMAND_LIST.map((command) => command.name.length), 5) + 2;
    const lines: OutputLine[] = [
      { kind: 'heading', text: 'AVAILABLE COMMANDS' },
      { kind: 'muted', text: '' },
      ...COMMAND_LIST.map((command) => ({
        kind: 'output' as const,
        text: `  ${command.name.padEnd(width)}${command.description}`,
      })),
      { kind: 'muted', text: '' },
      { kind: 'muted', text: 'Commands are case-insensitive. Use ↑/↓ for history and Tab to autocomplete.' },
    ];
    return { lines };
  },
};

const whoami: CommandDefinition = {
  name: 'whoami',
  description: 'Concise introduction',
  apiDependent: true,
  execute: async (_args, context) => {
    const profile = await context.api.getProfile();
    return {
      lines: [
        { kind: 'accent', text: profile.name },
        { kind: 'output', text: profile.identity },
        { kind: 'muted', text: `${profile.college} · ${profile.location}` },
        { kind: 'muted', text: `"${profile.tagline}"` },
      ],
    };
  },
};

const about: CommandDefinition = {
  name: 'about',
  description: 'About Me preview',
  apiDependent: true,
  execute: async (_args, context) => {
    const profile = await context.api.getProfile();
    const paragraphs = profile.aboutText
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
    const lines: OutputLine[] = [{ kind: 'heading', text: 'ABOUT ME' }, blankLine()];
    paragraphs.forEach((paragraph, index) => {
      wrapText(paragraph, 86).forEach((line) => lines.push({ kind: 'output', text: line }));
      if (index < paragraphs.length - 1) {
        lines.push(blankLine());
      }
    });
    lines.push(blankLine(), { kind: 'muted', text: "Type 'enter' to read the full story on the portfolio." });
    return { lines };
  },
};

const skills: CommandDefinition = {
  name: 'skills',
  description: 'Technical skills',
  apiDependent: true,
  execute: async (_args, context) => {
    const allSkills = await context.api.getSkills();
    const groups = groupSkills(allSkills);
    if (groups.length === 0) {
      return { lines: [{ kind: 'muted', text: 'No skills have been published yet.' }] };
    }
    const lines: OutputLine[] = [{ kind: 'heading', text: 'TECHNICAL SKILLS' }, blankLine()];
    groups.forEach((group) => {
      lines.push({ kind: 'accent', text: `▸ ${group.label}` });
      lines.push({ kind: 'output', text: `  ${group.skills.map((skill) => skill.name).join(' · ')}` });
    });
    lines.push(blankLine(), { kind: 'muted', text: `${allSkills.length} skills across ${groups.length} categories.` });
    return { lines };
  },
};

const projects: CommandDefinition = {
  name: 'projects',
  description: 'View projects',
  apiDependent: true,
  execute: async (_args, context) => {
    const allProjects = await context.api.getProjects();
    if (allProjects.length === 0) {
      return { lines: [{ kind: 'muted', text: 'No projects have been published yet.' }] };
    }
    const lines: OutputLine[] = [{ kind: 'heading', text: `PROJECTS (${allProjects.length})` }, blankLine()];
    allProjects.forEach((project, index) => {
      const tag = project.featured ? '  [FEATURED]' : '';
      lines.push({ kind: 'accent', text: `${index + 1}. ${project.name}${tag}` });
      wrapText(project.shortDescription, 74, '   ').forEach((line) => lines.push({ kind: 'output', text: line }));
      if (project.technologies.length > 0) {
        lines.push({ kind: 'muted', text: `   Tech: ${project.technologies.join(', ')}` });
      }
      if (project.githubUrl) {
        lines.push({ kind: 'muted', text: `   GitHub: ${project.githubUrl}` });
      }
      if (project.demoUrl) {
        lines.push({ kind: 'muted', text: `   Live:   ${project.demoUrl}` });
      }
      if (index < allProjects.length - 1) {
        lines.push(blankLine());
      }
    });
    lines.push(blankLine(), { kind: 'muted', text: "Type 'enter' to explore the full project cards on the portfolio." });
    return { lines };
  },
};

const experience: CommandDefinition = {
  name: 'experience',
  description: 'Leadership, training & achievements',
  apiDependent: true,
  execute: async (_args, context) => {
    const [experiences, achievements] = await Promise.all([
      context.api.getExperiences(),
      context.api.getAchievements(),
    ]);
    const lines: OutputLine[] = [{ kind: 'heading', text: 'LEADERSHIP & TRAINING' }, blankLine()];
    if (experiences.length === 0) {
      lines.push({ kind: 'muted', text: 'No experience entries published yet.' });
    }
    experiences.forEach((item) => {
      const period = [item.startDate, item.endDate].filter(Boolean).join(' – ');
      lines.push({ kind: 'accent', text: `▸ ${item.title}` });
      const meta = [item.organization, period].filter(Boolean).join(' · ');
      if (meta) {
        lines.push({ kind: 'muted', text: `   ${meta}` });
      }
    });
    lines.push(blankLine(), { kind: 'heading', text: 'ACHIEVEMENTS' }, blankLine());
    if (achievements.length === 0) {
      lines.push({ kind: 'muted', text: 'No achievements published yet.' });
    }
    achievements.forEach((item) => {
      const meta = [item.organization, item.date].filter(Boolean).join(' · ');
      lines.push({ kind: 'output', text: `★ ${item.title}${meta ? `  (${meta})` : ''}` });
    });
    lines.push(blankLine(), { kind: 'muted', text: "Type 'enter' to view the full timeline on the portfolio." });
    return { lines };
  },
};

const socials: CommandDefinition = {
  name: 'socials',
  description: 'Display GitHub and LinkedIn',
  apiDependent: true,
  execute: async (_args, context) => {
    const profile = await context.api.getProfile();
    return {
      lines: [
        { kind: 'heading', text: 'SOCIALS' },
        { kind: 'output', text: `GitHub    ${profile.githubUrl}` },
        { kind: 'output', text: `LinkedIn  ${profile.linkedinUrl}` },
      ],
    };
  },
};

const contact: CommandDefinition = {
  name: 'contact',
  description: 'Display contact information',
  apiDependent: true,
  execute: async (_args, context) => {
    const profile = await context.api.getProfile();
    return {
      lines: [
        { kind: 'heading', text: 'CONTACT' },
        { kind: 'output', text: `Email     ${profile.email}` },
        { kind: 'output', text: `GitHub    ${profile.githubUrl}` },
        { kind: 'output', text: `LinkedIn  ${profile.linkedinUrl}` },
        blankLine(),
        { kind: 'muted', text: "Type 'enter' and use the contact form to send a message directly." },
      ],
    };
  },
};

const clear: CommandDefinition = {
  name: 'clear',
  description: 'Clear the terminal output',
  execute: () => ({ lines: [], clear: true }),
};

const date: CommandDefinition = {
  name: 'date',
  description: 'Display the current local date',
  execute: (_args, context) => ({
    lines: [{ kind: 'output', text: context.now().toString() }],
  }),
};

const enter: CommandDefinition = {
  name: 'enter',
  description: 'Enter the portfolio',
  execute: () => ({
    lines: [{ kind: 'success', text: 'Launching PURAV.OS portfolio...' }],
    enter: true,
  }),
};

export const COMMANDS: Record<string, CommandDefinition> = {
  help,
  whoami,
  about,
  skills,
  projects,
  experience,
  socials,
  contact,
  clear,
  date,
  enter,
};

export const COMMAND_LIST: CommandDefinition[] = Object.values(COMMANDS);
export const COMMAND_NAMES: string[] = Object.keys(COMMANDS).sort();

/** Splits raw terminal input into a lower-cased command name and its arguments. */
export function parseCommand(input: string): { name: string; args: string[] } {
  const parts = input.trim().split(/\s+/).filter(Boolean);
  const name = (parts.shift() ?? '').toLowerCase();
  return { name, args: parts };
}

/** Returns commands starting with the given (case-insensitive) prefix. */
export function getCompletions(prefix: string): string[] {
  const normalized = prefix.trim().toLowerCase();
  if (!normalized) {
    return [];
  }
  return COMMAND_NAMES.filter((name) => name.startsWith(normalized));
}

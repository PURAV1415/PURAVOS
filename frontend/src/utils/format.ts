import type { Skill, SkillCategory } from '../types';

/** Formats an experience period from its verified (possibly partial) date labels. */
export function formatPeriod(startDate: string | null, endDate: string | null): string | null {
  const start = startDate?.trim();
  const end = endDate?.trim();
  if (start && end) {
    return `${start} – ${end}`;
  }
  if (start) {
    return `Since ${start}`;
  }
  if (end) {
    return `Until ${end}`;
  }
  return null;
}

/** Formats an ISO timestamp for display in the visitor's locale. */
export function formatDateTime(iso: string | number | undefined | null): string {
  if (iso === undefined || iso === null) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

/** URL-safe slug suggestion for admin forms. */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 120);
}

/** Initials used for image placeholders. */
export function initialsOf(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Detects the clearly marked editable placeholders created during seeding. */
export function isPlaceholderText(value: string | null | undefined): boolean {
  if (!value) {
    return false;
  }
  return /^\[?editable placeholder/i.test(value.trim()) || /^\[.*placeholder/i.test(value.trim());
}

export interface SkillGroup {
  category: SkillCategory;
  label: string;
  skills: Skill[];
}

const CATEGORY_ORDER: SkillCategory[] = ['PROGRAMMING', 'FRONTEND', 'BACKEND', 'TOOLS'];
const CATEGORY_LABELS: Record<SkillCategory, string> = {
  PROGRAMMING: 'Programming',
  FRONTEND: 'Frontend',
  BACKEND: 'Backend',
  TOOLS: 'Tools & Platforms',
};

/** Groups skills by category in the fixed presentation order. */
export function groupSkills(skills: Skill[]): SkillGroup[] {
  return CATEGORY_ORDER.map((category) => ({
    category,
    label: CATEGORY_LABELS[category],
    skills: skills.filter((skill) => skill.category === category),
  })).filter((group) => group.skills.length > 0);
}

/** Wraps plain text to a maximum width, preserving explicit line breaks. */
export function wrapText(text: string, width = 78, indent = ''): string[] {
  const result: string[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const words = rawLine.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      result.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      if (current.length === 0) {
        current = word;
      } else if (current.length + 1 + word.length <= width) {
        current += ` ${word}`;
      } else {
        result.push(indent + current);
        current = word;
      }
    }
    result.push(indent + current);
  }
  return result;
}

/** Truncates long text for compact list previews. */
export function truncate(value: string, max = 120): string {
  if (value.length <= max) {
    return value;
  }
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

/** Splits profile about text into paragraphs. */
export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

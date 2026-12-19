import { describe, expect, it } from 'vitest';
import {
  formatDateTime,
  formatPeriod,
  groupSkills,
  initialsOf,
  isPlaceholderText,
  slugify,
  splitParagraphs,
  truncate,
  wrapText,
} from './format';
import { CONTACT_LIMITS, hasErrors, validateContactForm } from './validation';
import { OFFLINE_SKILLS } from './offlineSnapshot';

describe('format helpers', () => {
  it('formats partial and complete date ranges', () => {
    expect(formatPeriod('2025', '2026')).toBe('2025 – 2026');
    expect(formatPeriod('2025', null)).toBe('Since 2025');
    expect(formatPeriod('', 'Present')).toBe('Until Present');
    expect(formatPeriod(null, null)).toBeNull();
    expect(formatPeriod('  ', '  ')).toBeNull();
  });

  it('formats ISO timestamps and tolerates empty or invalid values', () => {
    expect(formatDateTime(null)).toBe('');
    expect(formatDateTime(undefined)).toBe('');
    expect(formatDateTime('not-a-date')).toBe('');
    expect(formatDateTime('2026-12-19T10:00:00Z')).toMatch(/2026/);
    expect(formatDateTime(new Date('2026-12-19T10:00:00Z').getTime())).toMatch(/2026/);
  });

  it('builds URL-safe slugs', () => {
    expect(slugify('SyllabusAce')).toBe('syllabusace');
    expect(slugify('  Semantic Plagiarism Detection Agent! ')).toBe('semantic-plagiarism-detection-agent');
    expect(slugify('Café — Déjà Vu')).toBe('cafe-deja-vu');
    expect(slugify('---')).toBe('');
  });

  it('derives initials from the first two words', () => {
    expect(initialsOf('Purav M Asher')).toBe('PM');
    expect(initialsOf('PREEMINENT')).toBe('P');
    expect(initialsOf('  ')).toBe('');
  });

  it('detects seeded placeholders but not real content', () => {
    expect(isPlaceholderText('Editable placeholder — add a short description for PREEMINENT.')).toBe(true);
    expect(isPlaceholderText('[Editable placeholder — describe the problem.]')).toBe(true);
    expect(isPlaceholderText('  [TODO placeholder]')).toBe(true);
    expect(isPlaceholderText('Built a full-stack learning platform.')).toBe(false);
    expect(isPlaceholderText('')).toBe(false);
    expect(isPlaceholderText(null)).toBe(false);
  });

  it('groups skills in the fixed category order and hides empty groups', () => {
    const groups = groupSkills(OFFLINE_SKILLS);
    expect(groups.map((group) => group.label)).toEqual(['Programming', 'Frontend', 'Backend', 'Tools & Platforms']);
    expect(groups.flatMap((group) => group.skills)).toHaveLength(OFFLINE_SKILLS.length);
    expect(groups.find((group) => group.label === 'Backend')?.skills.map((skill) => skill.name)).toContain('Spring Boot');

    const onlyProgramming = OFFLINE_SKILLS.filter((skill) => skill.category === 'PROGRAMMING');
    expect(groupSkills(onlyProgramming).map((group) => group.label)).toEqual(['Programming']);
    expect(groupSkills([])).toEqual([]);
  });

  it('wraps text while preserving explicit line breaks', () => {
    const wrapped = wrapText('one two three four five\n\nlast', 9, '> ');
    // Width applies to the text itself; the indent prefix is added on top and blank lines stay blank.
    expect(wrapped).toEqual(['> one two', '> three', '> four five', '', '> last']);
    expect(wrapText('')).toEqual(['']);
  });

  it('truncates only text that exceeds the limit', () => {
    expect(truncate('short', 10)).toBe('short');
    expect(truncate('exactly ten', 11)).toBe('exactly ten');
    expect(truncate('0123456789abcdef', 10)).toBe('012345678…');
  });

  it('splits about text into trimmed paragraphs', () => {
    expect(splitParagraphs('First paragraph.\n\n  Second paragraph.  \n\n\nThird.')).toEqual([
      'First paragraph.',
      'Second paragraph.',
      'Third.',
    ]);
    expect(splitParagraphs('   ')).toEqual([]);
  });
});

describe('validateContactForm', () => {
  const valid = {
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    subject: 'Collaboration idea',
    message: 'I would love to collaborate on a new project with you.',
  };

  it('accepts a valid payload and trims before measuring', () => {
    expect(validateContactForm(valid)).toEqual({});
    expect(hasErrors(validateContactForm(valid))).toBe(false);
    expect(validateContactForm({ ...valid, name: '  Ada  ', message: `   ${valid.message}   ` })).toEqual({});
  });

  it('reports every missing field', () => {
    const errors = validateContactForm({ name: '', email: '', subject: '', message: '' });
    expect(errors).toEqual({
      name: 'Please enter your name.',
      email: 'Please enter your email address.',
      subject: 'Please enter a subject.',
      message: 'Please enter a message.',
    });
    expect(hasErrors(errors)).toBe(true);
  });

  it('enforces minimum lengths', () => {
    const errors = validateContactForm({ name: 'A', email: 'a@b.co', subject: 'Hi', message: 'short' });
    expect(errors.name).toBe('Name must be at least 2 characters.');
    expect(errors.subject).toBe('Subject must be at least 3 characters.');
    expect(errors.message).toBe('Message must be at least 10 characters.');
    expect(errors.email).toBeUndefined();
  });

  it('enforces maximum lengths', () => {
    const errors = validateContactForm({
      name: 'a'.repeat(CONTACT_LIMITS.nameMax + 1),
      email: `${'a'.repeat(CONTACT_LIMITS.emailMax)}@example.com`,
      subject: 's'.repeat(CONTACT_LIMITS.subjectMax + 1),
      message: 'm'.repeat(CONTACT_LIMITS.messageMax + 1),
    });
    expect(errors.name).toBe('Name must be at most 100 characters.');
    expect(errors.email).toBe('Email must be at most 160 characters.');
    expect(errors.subject).toBe('Subject must be at most 150 characters.');
    expect(errors.message).toBe('Message must be at most 3000 characters.');
  });

  it('rejects malformed email addresses', () => {
    for (const email of ['plainaddress', 'missing@tld', 'two@@at.com', 'spaces in@example.com', 'trailing@example.']) {
      expect(validateContactForm({ ...valid, email }).email).toBe('Please enter a valid email address.');
    }
  });
});

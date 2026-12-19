import type { ContactPayload } from '../types';

export type ContactField = keyof ContactPayload;
export type ContactErrors = Partial<Record<ContactField, string>>;

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 160,
  subjectMin: 3,
  subjectMax: 150,
  messageMin: 10,
  messageMax: 3000,
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Client-side validation mirroring the backend ContactRequest constraints. */
export function validateContactForm(values: ContactPayload): ContactErrors {
  const errors: ContactErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const subject = values.subject.trim();
  const message = values.message.trim();

  if (!name) {
    errors.name = 'Please enter your name.';
  } else if (name.length < CONTACT_LIMITS.nameMin) {
    errors.name = `Name must be at least ${CONTACT_LIMITS.nameMin} characters.`;
  } else if (name.length > CONTACT_LIMITS.nameMax) {
    errors.name = `Name must be at most ${CONTACT_LIMITS.nameMax} characters.`;
  }

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (email.length > CONTACT_LIMITS.emailMax) {
    errors.email = `Email must be at most ${CONTACT_LIMITS.emailMax} characters.`;
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!subject) {
    errors.subject = 'Please enter a subject.';
  } else if (subject.length < CONTACT_LIMITS.subjectMin) {
    errors.subject = `Subject must be at least ${CONTACT_LIMITS.subjectMin} characters.`;
  } else if (subject.length > CONTACT_LIMITS.subjectMax) {
    errors.subject = `Subject must be at most ${CONTACT_LIMITS.subjectMax} characters.`;
  }

  if (!message) {
    errors.message = 'Please enter a message.';
  } else if (message.length < CONTACT_LIMITS.messageMin) {
    errors.message = `Message must be at least ${CONTACT_LIMITS.messageMin} characters.`;
  } else if (message.length > CONTACT_LIMITS.messageMax) {
    errors.message = `Message must be at most ${CONTACT_LIMITS.messageMax} characters.`;
  }

  return errors;
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}

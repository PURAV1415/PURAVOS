import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Copy, Loader2, Mail, MapPin, Send } from 'lucide-react';
import { GithubIcon as Github, LinkedinIcon as Linkedin } from '../icons/BrandIcons';
import type { ContactPayload, DataSource, Profile } from '../../types';
import { publicService } from '../../services/publicService';
import { getErrorMessage, getFieldErrors, isCanceled } from '../../services/api';
import { cn } from '../../utils/cn';
import { validateContactForm, type ContactErrors, type ContactField } from '../../utils/validation';
import { useToast } from '../../context/ToastContext';
import Reveal from '../animations/Reveal';
import SectionHeading from './SectionHeading';

interface ContactSectionProps {
  profile: Profile;
  source: DataSource;
}

const EMPTY_FORM: ContactPayload = { name: '', email: '', subject: '', message: '' };

const FIELDS: Array<{
  name: ContactField;
  label: string;
  type: 'text' | 'email';
  placeholder: string;
  autoComplete?: string;
  rows?: number;
}> = [
  { name: 'name', label: 'Name', type: 'text', placeholder: 'Your name', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', autoComplete: 'email' },
  { name: 'subject', label: 'Subject', type: 'text', placeholder: 'What is this about?' },
  { name: 'message', label: 'Message', type: 'text', placeholder: 'Tell me what is on your mind…', rows: 5 },
];

/** Contact section: direct contact details on the left, validated message form on the right. */
export default function ContactSection({ profile, source }: ContactSectionProps) {
  const toast = useToast();
  const [values, setValues] = useState<ContactPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const offline = source !== 'network';

  const setField = (field: ContactField, value: string, validateLive: boolean) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (validateLive || touched[field]) {
      const nextErrors = validateContactForm(next);
      setErrors((current) => ({ ...current, [field]: nextErrors[field] }));
    }
    if (status) {
      setStatus(null);
    }
  };

  const handleBlur = (field: ContactField) => {
    setTouched((current) => ({ ...current, [field]: true }));
    const nextErrors = validateContactForm(values);
    setErrors((current) => ({ ...current, [field]: nextErrors[field] }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) {
      return;
    }
    const nextErrors = validateContactForm(values);
    setErrors(nextErrors);
    setTouched({ name: true, email: true, subject: true, message: true });
    if (Object.values(nextErrors).some(Boolean)) {
      setStatus({ kind: 'error', message: 'Please fix the highlighted fields before sending.' });
      return;
    }

    setSubmitting(true);
    setStatus(null);
    try {
      const message = await publicService.submitContact({
        name: values.name.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
      });
      setValues(EMPTY_FORM);
      setTouched({});
      setErrors({});
      setStatus({ kind: 'success', message });
      toast.success(message);
    } catch (error) {
      if (isCanceled(error)) {
        return;
      }
      const fieldErrors = getFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors as ContactErrors);
      }
      const message = getErrorMessage(error, 'Your message could not be sent. Please try again.');
      setStatus({ kind: 'error', message });
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      toast.success('Email address copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error('Could not copy the email address. Please copy it manually.');
    }
  };

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          index="05"
          label="Contact"
          title="Let's build something together."
          description="Have an idea, a question or an opportunity? Send a message and it will land directly in my inbox."
        />
        <h2 id="contact-title" className="sr-only">
          Contact
        </h2>

        <div className="mt-10 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal from="left" className="glass-card flex flex-col p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-white">Contact details</h3>
            <p className="mt-2 text-sm leading-relaxed text-fog">
              Prefer email or socials? Reach out through any of these.
            </p>

            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-950/40 p-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-sky-400/25 bg-sky-400/10 text-sky-300">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-dim">Email</p>
                  <a href={`mailto:${profile.email}`} className="block truncate text-sm font-medium text-mist transition hover:text-sky-300">
                    {profile.email}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={copyEmail}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700/60 px-2.5 py-1.5 text-xs text-fog transition hover:border-sky-400/60 hover:text-white"
                  aria-label="Copy email address"
                >
                  {copied ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>

              {profile.githubUrl && (
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-950/40 p-3.5 transition hover:border-sky-400/50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-600/50 bg-slate-800/60 text-mist">
                    <Github className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-dim">GitHub</p>
                    <p className="truncate text-sm font-medium text-mist">@PURAV1415</p>
                  </div>
                </a>
              )}

              {profile.linkedinUrl && (
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-950/40 p-3.5 transition hover:border-sky-400/50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-sky-400/25 bg-sky-500/10 text-sky-300">
                    <Linkedin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-dim">LinkedIn</p>
                    <p className="truncate text-sm font-medium text-mist">Purav M Asher</p>
                  </div>
                </a>
              )}

              <div className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-950/40 p-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-600/50 bg-slate-800/60 text-mist">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-dim">Based in</p>
                  <p className="text-sm font-medium text-mist">{profile.location}</p>
                </div>
              </div>
            </div>

            <p className="mt-auto pt-6 font-mono text-[11px] leading-relaxed text-dim">
              Responses usually arrive within a day or two. Your details are only used to reply to your message.
            </p>
          </Reveal>

          <Reveal from="right" className="glass-card p-6 sm:p-8">
            <form onSubmit={handleSubmit} noValidate aria-label="Contact form">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-white">Send a message</h3>
                <span className="font-mono text-[10px] uppercase tracking-wider text-dim">All fields required</span>
              </div>

              {offline && (
                <p className="mt-4 flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-100">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  The live service is currently unreachable, so sending may fail. You can still try — or email directly.
                </p>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {FIELDS.map((field) => {
                  const error = errors[field.name];
                  const isTextarea = field.name === 'message';
                  const shared = {
                    id: `contact-${field.name}`,
                    name: field.name,
                    value: values[field.name],
                    placeholder: field.placeholder,
                    'aria-invalid': error ? ('true' as const) : undefined,
                    'aria-describedby': error ? `contact-${field.name}-error` : undefined,
                    className: cn('field-input', isTextarea && 'min-h-[132px] resize-y'),
                    onBlur: () => handleBlur(field.name),
                    disabled: submitting,
                  };
                  return (
                    <div key={field.name} className={cn(isTextarea ? 'sm:col-span-2' : 'sm:col-span-1')}>
                      <label htmlFor={`contact-${field.name}`} className="field-label">
                        {field.label}
                      </label>
                      {isTextarea ? (
                        <textarea
                          {...shared}
                          rows={field.rows}
                          onChange={(event) => setField(field.name, event.target.value, false)}
                        />
                      ) : (
                        <input
                          {...shared}
                          type={field.type}
                          autoComplete={field.autoComplete}
                          maxLength={field.name === 'name' ? 100 : field.name === 'email' ? 160 : 150}
                          onChange={(event) => setField(field.name, event.target.value, false)}
                        />
                      )}
                      {error && (
                        <p id={`contact-${field.name}-error`} className="field-error" role="alert">
                          {error}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Sending…
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Send Message
                    </>
                  )}
                </button>
                <p className="font-mono text-[11px] text-dim">Typical reply time: 1–2 days</p>
              </div>

              <div aria-live="polite" className="min-h-[1px]">
                {status && (
                  <p
                    role={status.kind === 'error' ? 'alert' : 'status'}
                    data-testid="contact-status"
                    className={cn(
                      'mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm leading-relaxed',
                      status.kind === 'success'
                        ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100'
                        : 'border-rose-400/30 bg-rose-400/10 text-rose-100',
                    )}
                  >
                    {status.kind === 'success' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{status.message}</span>
                  </p>
                )}
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, RotateCcw, Save } from 'lucide-react';
import { adminService } from '../services/adminService';
import type { Profile, ProfilePayload } from '../types';
import { formatDateTime } from '../utils/format';
import { useToast } from '../context/ToastContext';
import { FormError, TextArea, TextField, errorFor } from './fields';
import { PanelError, PanelHeader, PanelLoading } from './ui';
import { useAdminErrorHandler } from './useAdminError';

function toPayload(profile: Profile): ProfilePayload {
  return {
    name: profile.name,
    headline: profile.headline,
    identity: profile.identity,
    tagline: profile.tagline,
    heroDescription: profile.heroDescription,
    philosophy: profile.philosophy,
    aboutText: profile.aboutText,
    education: profile.education,
    college: profile.college,
    location: profile.location,
    email: profile.email,
    githubUrl: profile.githubUrl,
    linkedinUrl: profile.linkedinUrl,
    photoUrl: profile.photoUrl ?? '',
  };
}

/** Admin editor for the single profile record powering the hero, about and contact sections. */
export default function ProfilePanel() {
  const toast = useToast();
  const handleError = useAdminErrorHandler();
  const [loaded, setLoaded] = useState<Profile | null>(null);
  const [values, setValues] = useState<ProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const profile = await adminService.getProfile();
      setLoaded(profile);
      setValues(toPayload(profile));
      setErrors({});
      setFormError(null);
    } catch (err) {
      setLoadError(handleError(err, 'The profile could not be loaded.').message);
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = <K extends keyof ProfilePayload>(key: K, value: ProfilePayload[K]) => {
    setValues((current) => (current ? { ...current, [key]: value } : current));
    if (errors[key as string]) {
      setErrors((current) => ({ ...current, [key as string]: '' }));
    }
  };

  const dirty = Boolean(loaded && values && JSON.stringify(toPayload(loaded)) !== JSON.stringify(values));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values || saving) return;
    setSaving(true);
    setFormError(null);
    setErrors({});
    try {
      const payload: ProfilePayload = {
        ...values,
        name: values.name.trim(),
        headline: values.headline.trim(),
        identity: values.identity.trim(),
        tagline: values.tagline.trim(),
        heroDescription: values.heroDescription.trim(),
        philosophy: values.philosophy.trim(),
        aboutText: values.aboutText.trim(),
        education: values.education.trim(),
        college: values.college.trim(),
        location: values.location.trim(),
        email: values.email.trim(),
        githubUrl: values.githubUrl.trim(),
        linkedinUrl: values.linkedinUrl.trim(),
        photoUrl: values.photoUrl && values.photoUrl.trim() ? values.photoUrl.trim() : null,
      };
      const saved = await adminService.updateProfile(payload);
      setLoaded(saved);
      setValues(toPayload(saved));
      toast.success('Profile saved. Public pages will show the update immediately.');
    } catch (error) {
      const info = handleError(error, 'The profile could not be saved.');
      setErrors(info.fieldErrors);
      setFormError(info.message);
      toast.error(info.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PanelHeader
        title="Profile"
        description="Your name, positioning statement, about text and contact details. Changes appear on the public portfolio, in the terminal and in the offline-safe API responses."
        action={
          loaded ? (
            <span className="font-mono text-[11px] text-dim">Last updated {formatDateTime(loaded.updatedAt)}</span>
          ) : undefined
        }
      />

      {loadError && <PanelError message={loadError} onRetry={() => void load()} />}

      {loading && !values ? (
        <PanelLoading label="Loading profile…" />
      ) : values ? (
        <form onSubmit={submit} noValidate className="space-y-6" aria-label="Edit profile">
          {formError && <FormError message={formError} />}

          <section className="glass-card space-y-4 p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-sky-200">Identity</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField id="profile-name" label="Full name" required value={values.name} onChange={(v) => update('name', v)} error={errorFor(errors, 'name')} disabled={saving} />
              <TextField id="profile-headline" label="Headline" required value={values.headline} onChange={(v) => update('headline', v)} error={errorFor(errors, 'headline')} hint="Short positioning line, e.g. “Developer. Explorer. Problem Solver.”" disabled={saving} />
            </div>
            <TextField id="profile-identity" label="Identity line" required value={values.identity} onChange={(v) => update('identity', v)} error={errorFor(errors, 'identity')} disabled={saving} />
            <TextField id="profile-tagline" label="Tagline" required value={values.tagline} onChange={(v) => update('tagline', v)} error={errorFor(errors, 'tagline')} disabled={saving} />
            <TextArea id="profile-hero" label="Hero description" required rows={2} value={values.heroDescription} onChange={(v) => update('heroDescription', v)} error={errorFor(errors, 'heroDescription')} disabled={saving} />
          </section>

          <section className="glass-card space-y-4 p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-sky-200">About</h3>
            <TextArea id="profile-philosophy" label="Philosophy" required rows={2} value={values.philosophy} onChange={(v) => update('philosophy', v)} error={errorFor(errors, 'philosophy')} hint="Shown as the intro line in the About section." disabled={saving} />
            <TextArea id="profile-about" label="About Me text" required rows={9} value={values.aboutText} onChange={(v) => update('aboutText', v)} error={errorFor(errors, 'aboutText')} hint="Separate paragraphs with a blank line." disabled={saving} />
          </section>

          <section className="glass-card space-y-4 p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-sky-200">Education &amp; location</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField id="profile-education" label="Education" required value={values.education} onChange={(v) => update('education', v)} error={errorFor(errors, 'education')} disabled={saving} />
              <TextField id="profile-college" label="College" required value={values.college} onChange={(v) => update('college', v)} error={errorFor(errors, 'college')} disabled={saving} />
            </div>
            <TextField id="profile-location" label="Location" required value={values.location} onChange={(v) => update('location', v)} error={errorFor(errors, 'location')} disabled={saving} />
          </section>

          <section className="glass-card space-y-4 p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-sky-200">Contact &amp; links</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField id="profile-email" label="Email" type="email" required value={values.email} onChange={(v) => update('email', v)} error={errorFor(errors, 'email')} disabled={saving} />
              <TextField id="profile-photo" label="Photo URL" type="url" value={values.photoUrl ?? ''} onChange={(v) => update('photoUrl', v)} error={errorFor(errors, 'photoUrl')} hint="Optional. Leave empty to show your initials." placeholder="https://…" disabled={saving} />
              <TextField id="profile-github" label="GitHub URL" type="url" required value={values.githubUrl} onChange={(v) => update('githubUrl', v)} error={errorFor(errors, 'githubUrl')} disabled={saving} />
              <TextField id="profile-linkedin" label="LinkedIn URL" type="url" required value={values.linkedinUrl} onChange={(v) => update('linkedinUrl', v)} error={errorFor(errors, 'linkedinUrl')} disabled={saving} />
            </div>
          </section>

          <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700/60 bg-[#0b1120]/95 px-4 py-3 backdrop-blur">
            <p className="text-xs text-fog">
              {dirty ? 'You have unsaved changes.' : 'All changes are saved.'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  if (loaded) {
                    setValues(toPayload(loaded));
                    setErrors({});
                    setFormError(null);
                  }
                }}
                disabled={!dirty || saving}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving || !dirty}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
                {saving ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </div>
        </form>
      ) : null}
    </div>
  );
}

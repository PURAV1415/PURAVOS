import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Briefcase, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminService } from '../services/adminService';
import type { Experience, ExperiencePayload, ExperienceType } from '../types';
import { formatPeriod } from '../utils/format';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import { FormError, SelectField, TextArea, TextField, errorFor } from './fields';
import { PanelEmpty, PanelError, PanelHeader, PanelLoading } from './ui';
import { useAdminErrorHandler } from './useAdminError';

const TYPE_OPTIONS: Array<{ value: ExperienceType; label: string }> = [
  { value: 'LEADERSHIP', label: 'Leadership' },
  { value: 'TRAINING', label: 'Training' },
];

const EMPTY: ExperiencePayload = {
  title: '',
  organization: '',
  description: '',
  startDate: '',
  endDate: '',
  type: 'LEADERSHIP',
  displayOrder: null,
};

const nullable = (value: string | null | undefined): string | null => {
  const trimmed = (value ?? '').trim();
  return trimmed.length > 0 ? trimmed : null;
};

interface ExperienceFormProps {
  item: Experience | null;
  onClose: () => void;
  onSaved: (item: Experience, created: boolean) => void;
}

function ExperienceForm({ item, onClose, onSaved }: ExperienceFormProps) {
  const handleError = useAdminErrorHandler();
  const isEdit = item !== null;
  const [values, setValues] = useState<ExperiencePayload>(() =>
    item
      ? {
          title: item.title,
          organization: item.organization ?? '',
          description: item.description ?? '',
          startDate: item.startDate ?? '',
          endDate: item.endDate ?? '',
          type: item.type,
          displayOrder: item.displayOrder,
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const update = <K extends keyof ExperiencePayload>(key: K, value: ExperiencePayload[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError(null);
    setErrors({});
    try {
      const payload: ExperiencePayload = {
        title: values.title.trim(),
        organization: nullable(values.organization),
        description: nullable(values.description),
        startDate: nullable(values.startDate),
        endDate: nullable(values.endDate),
        type: values.type,
        displayOrder: values.displayOrder,
      };
      const saved = isEdit ? await adminService.updateExperience(item.id, payload) : await adminService.createExperience(payload);
      onSaved(saved, !isEdit);
    } catch (error) {
      const info = handleError(error, 'The experience entry could not be saved.');
      setErrors(info.fieldErrors);
      setFormError(info.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={isEdit ? `Edit — ${item.title}` : 'Add experience'}
      description="Dates are free-text with year granularity only (for example “2025”); leave them empty if unknown."
      onClose={() => {
        if (!saving) onClose();
      }}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="experience-form" className="btn btn-primary btn-sm" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add experience'}
          </button>
        </>
      }
    >
      <form id="experience-form" onSubmit={submit} noValidate className="space-y-4">
        {formError && <FormError message={formError} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="exp-title"
            label="Title"
            required
            value={values.title}
            onChange={(value) => update('title', value)}
            error={errorFor(errors, 'title')}
            placeholder="e.g. NSS Vice President"
            disabled={saving}
          />
          <TextField
            id="exp-org"
            label="Organization"
            value={values.organization ?? ''}
            onChange={(value) => update('organization', value)}
            error={errorFor(errors, 'organization')}
            placeholder="e.g. NSS"
            disabled={saving}
          />
        </div>
        <TextArea
          id="exp-description"
          label="Description"
          rows={3}
          value={values.description ?? ''}
          onChange={(value) => update('description', value)}
          error={errorFor(errors, 'description')}
          disabled={saving}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            id="exp-start"
            label="Start"
            value={values.startDate ?? ''}
            onChange={(value) => update('startDate', value)}
            error={errorFor(errors, 'startDate')}
            placeholder="2025"
            disabled={saving}
          />
          <TextField
            id="exp-end"
            label="End"
            value={values.endDate ?? ''}
            onChange={(value) => update('endDate', value)}
            error={errorFor(errors, 'endDate')}
            placeholder="2026 (or “Present”)"
            disabled={saving}
          />
          <TextField
            id="exp-order"
            label="Display order"
            type="number"
            value={values.displayOrder === null ? '' : String(values.displayOrder)}
            onChange={(value) => {
              const trimmed = value.trim();
              if (trimmed === '') update('displayOrder', null);
              else {
                const parsed = Number.parseInt(trimmed, 10);
                update('displayOrder', Number.isNaN(parsed) ? null : parsed);
              }
            }}
            error={errorFor(errors, 'displayOrder')}
            disabled={saving}
          />
        </div>
        <SelectField
          id="exp-type"
          label="Type"
          value={values.type}
          onChange={(value) => update('type', value as ExperienceType)}
          options={TYPE_OPTIONS}
          error={errorFor(errors, 'type')}
          disabled={saving}
        />
      </form>
    </Modal>
  );
}

/** Admin management for the leadership & training timeline. */
export default function ExperiencePanel() {
  const toast = useToast();
  const handleError = useAdminErrorHandler();
  const [items, setItems] = useState<Experience[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Experience | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Experience | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await adminService.listExperiences());
    } catch (err) {
      setError(handleError(err, 'Experience entries could not be loaded.').message);
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmDelete = async () => {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      await adminService.deleteExperience(deleting.id);
      toast.success(`Deleted “${deleting.title}”.`);
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(handleError(err, 'The entry could not be deleted.').message);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PanelHeader
        title="Experience"
        description="Leadership roles and training shown on the timeline. Lower display orders appear first."
        action={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add experience
          </button>
        }
      />

      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading && !items ? (
        <PanelLoading label="Loading experience…" />
      ) : items && items.length === 0 && !error ? (
        <PanelEmpty icon={Briefcase} title="No experience entries yet" description="Add leadership roles or training you want to highlight." />
      ) : items ? (
        <ul className="space-y-3" aria-busy={loading}>
          {items.map((item) => (
            <li key={item.id} className="glass-card flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-white">{item.title}</h3>
                  <span className="chip">{item.type === 'LEADERSHIP' ? 'Leadership' : 'Training'}</span>
                  <span className="chip chip-muted">#{item.displayOrder}</span>
                </div>
                <p className="mt-1 text-sm text-sky-300">
                  {[item.organization, formatPeriod(item.startDate, item.endDate)].filter(Boolean).join(' · ') || '—'}
                </p>
                {item.description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fog">{item.description}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(item)} aria-label={`Edit ${item.title}`}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(item)} aria-label={`Delete ${item.title}`}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {editing !== null && (
        <ExperienceForm
          item={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(saved, created) => {
            setEditing(null);
            toast.success(created ? `Added “${saved.title}”.` : `Saved “${saved.title}”.`);
            void load();
          }}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete experience entry?"
        message={`“${deleting?.title ?? ''}” will be permanently removed from the timeline.`}
        confirmLabel="Delete entry"
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

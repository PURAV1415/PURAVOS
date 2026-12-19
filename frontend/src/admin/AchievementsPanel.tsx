import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Award, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminService } from '../services/adminService';
import type { Achievement, AchievementPayload } from '../types';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import { FormError, TextArea, TextField, errorFor } from './fields';
import { PanelEmpty, PanelError, PanelHeader, PanelLoading } from './ui';
import { useAdminErrorHandler } from './useAdminError';

const EMPTY: AchievementPayload = { title: '', organization: '', description: '', date: '', displayOrder: null };

const nullable = (value: string | null | undefined): string | null => {
  const trimmed = (value ?? '').trim();
  return trimmed.length > 0 ? trimmed : null;
};

interface AchievementFormProps {
  item: Achievement | null;
  onClose: () => void;
  onSaved: (item: Achievement, created: boolean) => void;
}

function AchievementForm({ item, onClose, onSaved }: AchievementFormProps) {
  const handleError = useAdminErrorHandler();
  const isEdit = item !== null;
  const [values, setValues] = useState<AchievementPayload>(() =>
    item
      ? {
          title: item.title,
          organization: item.organization ?? '',
          description: item.description ?? '',
          date: item.date ?? '',
          displayOrder: item.displayOrder,
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const update = <K extends keyof AchievementPayload>(key: K, value: AchievementPayload[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError(null);
    setErrors({});
    try {
      const payload: AchievementPayload = {
        title: values.title.trim(),
        organization: nullable(values.organization),
        description: nullable(values.description),
        date: nullable(values.date),
        displayOrder: values.displayOrder,
      };
      const saved = isEdit ? await adminService.updateAchievement(item.id, payload) : await adminService.createAchievement(payload);
      onSaved(saved, !isEdit);
    } catch (error) {
      const info = handleError(error, 'The achievement could not be saved.');
      setErrors(info.fieldErrors);
      setFormError(info.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={isEdit ? `Edit achievement — ${item.title}` : 'Add achievement'}
      description="Date is free-text with year granularity only (for example “2025”); leave it empty if unknown."
      onClose={() => {
        if (!saving) onClose();
      }}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="achievement-form" className="btn btn-primary btn-sm" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add achievement'}
          </button>
        </>
      }
    >
      <form id="achievement-form" onSubmit={submit} noValidate className="space-y-4">
        {formError && <FormError message={formError} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="ach-title"
            label="Title"
            required
            value={values.title}
            onChange={(value) => update('title', value)}
            error={errorFor(errors, 'title')}
            placeholder="e.g. 3rd Prize – Frost AI"
            disabled={saving}
          />
          <TextField
            id="ach-org"
            label="Organization"
            value={values.organization ?? ''}
            onChange={(value) => update('organization', value)}
            error={errorFor(errors, 'organization')}
            placeholder="e.g. GDG HITAM"
            disabled={saving}
          />
        </div>
        <TextArea
          id="ach-description"
          label="Description"
          rows={3}
          value={values.description ?? ''}
          onChange={(value) => update('description', value)}
          error={errorFor(errors, 'description')}
          disabled={saving}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="ach-date"
            label="Date / year"
            value={values.date ?? ''}
            onChange={(value) => update('date', value)}
            error={errorFor(errors, 'date')}
            placeholder="2025"
            disabled={saving}
          />
          <TextField
            id="ach-order"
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
            hint="Leave empty to add at the end."
            disabled={saving}
          />
        </div>
      </form>
    </Modal>
  );
}

/** Admin management for achievements & awards. */
export default function AchievementsPanel() {
  const toast = useToast();
  const handleError = useAdminErrorHandler();
  const [items, setItems] = useState<Achievement[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Achievement | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Achievement | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await adminService.listAchievements());
    } catch (err) {
      setError(handleError(err, 'Achievements could not be loaded.').message);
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
      await adminService.deleteAchievement(deleting.id);
      toast.success(`Deleted “${deleting.title}”.`);
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(handleError(err, 'The achievement could not be deleted.').message);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PanelHeader
        title="Achievements"
        description="Hackathon results and recognitions shown alongside the experience timeline."
        action={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add achievement
          </button>
        }
      />

      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading && !items ? (
        <PanelLoading label="Loading achievements…" />
      ) : items && items.length === 0 && !error ? (
        <PanelEmpty icon={Award} title="No achievements yet" description="Add hackathon results and awards worth showing." />
      ) : items ? (
        <ul className="grid gap-3 md:grid-cols-2" aria-busy={loading}>
          {items.map((item) => (
            <li key={item.id} className="glass-card flex flex-col justify-between gap-4 p-4 sm:p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-white">{item.title}</h3>
                  <span className="chip chip-muted shrink-0">#{item.displayOrder}</span>
                </div>
                {(item.organization || item.date) && (
                  <p className="mt-1 font-mono text-[11px] text-sky-300">
                    {[item.organization, item.date].filter(Boolean).join(' · ')}
                  </p>
                )}
                {item.description && <p className="mt-2 text-sm leading-relaxed text-fog">{item.description}</p>}
              </div>
              <div className="flex items-center gap-1.5">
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
        <AchievementForm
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
        title="Delete achievement?"
        message={`“${deleting?.title ?? ''}” will be permanently removed from the portfolio.`}
        confirmLabel="Delete achievement"
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

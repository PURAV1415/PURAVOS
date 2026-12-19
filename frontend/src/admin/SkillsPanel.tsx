import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminService } from '../services/adminService';
import type { Skill, SkillCategory, SkillPayload } from '../types';
import { cn } from '../utils/cn';
import { groupSkills } from '../utils/format';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import { CheckboxField, FormError, SelectField, TextField, errorFor } from './fields';
import { PanelEmpty, PanelError, PanelHeader, PanelLoading } from './ui';
import { useAdminErrorHandler } from './useAdminError';

const CATEGORY_OPTIONS: Array<{ value: SkillCategory; label: string }> = [
  { value: 'PROGRAMMING', label: 'Programming' },
  { value: 'FRONTEND', label: 'Frontend' },
  { value: 'BACKEND', label: 'Backend' },
  { value: 'TOOLS', label: 'Tools & Platforms' },
];

const EMPTY: SkillPayload = { name: '', category: 'PROGRAMMING', icon: '', displayOrder: null, active: true };

interface SkillFormProps {
  skill: Skill | null;
  onClose: () => void;
  onSaved: (skill: Skill, created: boolean) => void;
}

function SkillForm({ skill, onClose, onSaved }: SkillFormProps) {
  const handleError = useAdminErrorHandler();
  const isEdit = skill !== null;
  const [values, setValues] = useState<SkillPayload>(() =>
    skill
      ? { name: skill.name, category: skill.category, icon: skill.icon ?? '', displayOrder: skill.displayOrder, active: skill.active }
      : EMPTY,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const update = <K extends keyof SkillPayload>(key: K, value: SkillPayload[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError(null);
    setErrors({});
    try {
      const payload: SkillPayload = {
        name: values.name.trim(),
        category: values.category,
        icon: values.icon && values.icon.trim() ? values.icon.trim() : null,
        displayOrder: values.displayOrder,
        active: values.active,
      };
      const saved = isEdit ? await adminService.updateSkill(skill.id, payload) : await adminService.createSkill(payload);
      onSaved(saved, !isEdit);
    } catch (error) {
      const info = handleError(error, 'The skill could not be saved.');
      setErrors(info.fieldErrors);
      setFormError(info.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={isEdit ? `Edit skill — ${skill.name}` : 'Add a skill'}
      description="Skills are grouped by category on the public portfolio and in the terminal."
      onClose={() => {
        if (!saving) onClose();
      }}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="skill-form" className="btn btn-primary btn-sm" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add skill'}
          </button>
        </>
      }
    >
      <form id="skill-form" onSubmit={submit} noValidate className="space-y-4">
        {formError && <FormError message={formError} />}
        <TextField
          id="skill-name"
          label="Name"
          required
          value={values.name}
          onChange={(value) => update('name', value)}
          error={errorFor(errors, 'name')}
          placeholder="e.g. TypeScript"
          disabled={saving}
        />
        <SelectField
          id="skill-category"
          label="Category"
          value={values.category}
          onChange={(value) => update('category', value as SkillCategory)}
          options={CATEGORY_OPTIONS}
          error={errorFor(errors, 'category')}
          disabled={saving}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="skill-icon"
            label="Icon key"
            value={values.icon ?? ''}
            onChange={(value) => update('icon', value)}
            error={errorFor(errors, 'icon')}
            hint="Optional short identifier, e.g. java."
            disabled={saving}
          />
          <TextField
            id="skill-order"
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
        <CheckboxField
          id="skill-active"
          label="Visible on the portfolio"
          hint="Hidden skills remain in this list but are not shown publicly."
          checked={values.active}
          onChange={(checked) => update('active', checked)}
          disabled={saving}
        />
      </form>
    </Modal>
  );
}

/** Admin skill management: full list grouped by category with create / edit / delete. */
export default function SkillsPanel() {
  const toast = useToast();
  const handleError = useAdminErrorHandler();
  const [skills, setSkills] = useState<Skill[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Skill | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Skill | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSkills(await adminService.listSkills());
    } catch (err) {
      setError(handleError(err, 'Skills could not be loaded.').message);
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
      await adminService.deleteSkill(deleting.id);
      toast.success(`Deleted “${deleting.name}”.`);
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(handleError(err, 'The skill could not be deleted.').message);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  const groups = skills ? groupSkills(skills) : [];

  return (
    <div className="space-y-6">
      <PanelHeader
        title="Skills"
        description="Everything listed here appears in the Skills section and in the terminal's `skills` command. Shown grouped by category."
        action={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add skill
          </button>
        }
      />

      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading && !skills ? (
        <PanelLoading label="Loading skills…" />
      ) : skills && skills.length === 0 && !error ? (
        <PanelEmpty title="No skills yet" description="Add the technologies and tools you work with." />
      ) : skills ? (
        <div className={cn('space-y-5 transition-opacity', loading && 'opacity-60')} aria-busy={loading}>
          {groups.map((group) => (
            <section key={group.category} aria-label={group.label} className="glass-card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-white">{group.label}</h3>
                <span className="font-mono text-[11px] text-dim">{group.skills.length}</span>
              </div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {group.skills.map((skill) => (
                  <li
                    key={skill.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/50 bg-slate-950/40 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-mist">
                        {skill.name}
                        <span className="font-mono text-[10px] text-dim">#{skill.displayOrder}</span>
                        {!skill.active && (
                          <span className="chip chip-muted !py-0 text-[10px]">Hidden</span>
                        )}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        className="rounded-lg p-2 text-fog transition hover:bg-slate-700/50 hover:text-white"
                        onClick={() => setEditing(skill)}
                        aria-label={`Edit ${skill.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="rounded-lg p-2 text-rose-300/80 transition hover:bg-rose-400/15 hover:text-rose-200"
                        onClick={() => setDeleting(skill)}
                        aria-label={`Delete ${skill.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      {editing !== null && (
        <SkillForm
          skill={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(skill, created) => {
            setEditing(null);
            toast.success(created ? `Added “${skill.name}”.` : `Saved “${skill.name}”.`);
            void load();
          }}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete skill?"
        message={`“${deleting?.name ?? ''}” will be removed from your skills everywhere on the site. This cannot be undone.`}
        confirmLabel="Delete skill"
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

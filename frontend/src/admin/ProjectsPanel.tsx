import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { FolderGit2, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminService } from '../services/adminService';
import type { PageResponse, Project, ProjectPayload } from '../types';
import { cn } from '../utils/cn';
import { slugify } from '../utils/format';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import { CheckboxField, FormError, TextArea, TextField, errorFor } from './fields';
import { PanelEmpty, PanelError, PanelHeader, PanelLoading, Pagination } from './ui';
import { useAdminErrorHandler } from './useAdminError';

const PAGE_SIZE = 8;

const EMPTY_PAYLOAD: ProjectPayload = {
  name: '',
  slug: '',
  shortDescription: '',
  fullDescription: '',
  problemStatement: '',
  personalContribution: '',
  technologies: [],
  githubUrl: '',
  demoUrl: '',
  imageUrl: '',
  featured: false,
  displayOrder: null,
  active: true,
};

function toPayload(project: Project): ProjectPayload {
  return {
    name: project.name,
    slug: project.slug,
    shortDescription: project.shortDescription,
    fullDescription: project.fullDescription,
    problemStatement: project.problemStatement ?? '',
    personalContribution: project.personalContribution ?? '',
    technologies: project.technologies,
    githubUrl: project.githubUrl ?? '',
    demoUrl: project.demoUrl ?? '',
    imageUrl: project.imageUrl ?? '',
    featured: project.featured,
    displayOrder: project.displayOrder,
    active: project.active,
  };
}

function nullable(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

interface ProjectFormProps {
  project: Project | null;
  onClose: () => void;
  onSaved: (project: Project, created: boolean) => void;
}

function ProjectForm({ project, onClose, onSaved }: ProjectFormProps) {
  const handleError = useAdminErrorHandler();
  const isEdit = project !== null;
  const [values, setValues] = useState<ProjectPayload>(() => (project ? toPayload(project) : EMPTY_PAYLOAD));
  const [techText, setTechText] = useState(() => (project ? project.technologies.join(', ') : ''));
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const update = <K extends keyof ProjectPayload>(key: K, value: ProjectPayload[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key as string]) {
      setErrors((current) => ({ ...current, [key as string]: '' }));
    }
  };

  const onNameChange = (name: string) => {
    setValues((current) => ({
      ...current,
      name,
      slug: slugTouched ? current.slug : slugify(name),
    }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) {
      return;
    }
    const technologies = Array.from(
      new Set(
        techText
          .split(/[,\n]/)
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    );
    const orderText = values.displayOrder === null ? '' : String(values.displayOrder);
    const parsedOrder = orderText.trim() === '' ? null : Number.parseInt(orderText, 10);

    const payload: ProjectPayload = {
      name: values.name.trim(),
      slug: values.slug.trim().toLowerCase(),
      shortDescription: values.shortDescription.trim(),
      fullDescription: values.fullDescription.trim(),
      problemStatement: nullable(values.problemStatement ?? ''),
      personalContribution: nullable(values.personalContribution ?? ''),
      technologies,
      githubUrl: nullable(values.githubUrl ?? ''),
      demoUrl: nullable(values.demoUrl ?? ''),
      imageUrl: nullable(values.imageUrl ?? ''),
      featured: values.featured,
      displayOrder: parsedOrder !== null && Number.isFinite(parsedOrder) ? parsedOrder : null,
      active: values.active,
    };

    setSaving(true);
    setFormError(null);
    setErrors({});
    try {
      const saved = isEdit ? await adminService.updateProject(project.id, payload) : await adminService.createProject(payload);
      onSaved(saved, !isEdit);
    } catch (error) {
      const info = handleError(error, 'The project could not be saved. Please check the form and try again.');
      setErrors(info.fieldErrors);
      setFormError(info.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={isEdit ? `Edit project — ${project.name}` : 'Add a new project'}
      description="Fields are validated on the server. URLs must start with http:// or https://."
      onClose={() => {
        if (!saving) onClose();
      }}
      size="xl"
      footer={
        <>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="project-form" className="btn btn-primary btn-sm" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create project'}
          </button>
        </>
      }
    >
      <form id="project-form" onSubmit={submit} noValidate className="space-y-5">
        {formError && <FormError message={formError} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="project-name"
            label="Name"
            required
            value={values.name}
            onChange={onNameChange}
            error={errorFor(errors, 'name')}
            placeholder="e.g. SyllabusAce"
            disabled={saving}
          />
          <TextField
            id="project-slug"
            label="Slug"
            required
            value={values.slug}
            onChange={(value) => {
              setSlugTouched(true);
              update('slug', value);
            }}
            error={errorFor(errors, 'slug')}
            hint="Lowercase letters, numbers and hyphens. Used as the public identifier."
            placeholder="syllabusace"
            disabled={saving}
          />
        </div>

        <TextArea
          id="project-short"
          label="Short description"
          required
          rows={2}
          value={values.shortDescription}
          onChange={(value) => update('shortDescription', value)}
          error={errorFor(errors, 'shortDescription')}
          disabled={saving}
        />

        <TextArea
          id="project-full"
          label="Full description"
          required
          rows={4}
          value={values.fullDescription}
          onChange={(value) => update('fullDescription', value)}
          error={errorFor(errors, 'fullDescription')}
          disabled={saving}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextArea
            id="project-problem"
            label="Problem statement"
            rows={3}
            value={values.problemStatement ?? ''}
            onChange={(value) => update('problemStatement', value)}
            error={errorFor(errors, 'problemStatement')}
            disabled={saving}
          />
          <TextArea
            id="project-contribution"
            label="Personal contribution"
            rows={3}
            value={values.personalContribution ?? ''}
            onChange={(value) => update('personalContribution', value)}
            error={errorFor(errors, 'personalContribution')}
            disabled={saving}
          />
        </div>

        <TextField
          id="project-technologies"
          label="Technologies"
          value={techText}
          onChange={(value) => {
            setTechText(value);
            if (errorFor(errors, 'technologies')) setErrors((current) => ({ ...current, technologies: '' }));
          }}
          error={errorFor(errors, 'technologies')}
          hint="Separate technologies with commas, e.g. Java, Spring Boot, MySQL."
          placeholder="Java, Spring Boot, MySQL"
          disabled={saving}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            id="project-github"
            label="GitHub URL"
            type="url"
            value={values.githubUrl ?? ''}
            onChange={(value) => update('githubUrl', value)}
            error={errorFor(errors, 'githubUrl')}
            placeholder="https://github.com/…"
            disabled={saving}
          />
          <TextField
            id="project-demo"
            label="Live demo URL"
            type="url"
            value={values.demoUrl ?? ''}
            onChange={(value) => update('demoUrl', value)}
            error={errorFor(errors, 'demoUrl')}
            placeholder="https://…"
            disabled={saving}
          />
          <TextField
            id="project-image"
            label="Image URL"
            type="url"
            value={values.imageUrl ?? ''}
            onChange={(value) => update('imageUrl', value)}
            error={errorFor(errors, 'imageUrl')}
            placeholder="https://…"
            disabled={saving}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3 sm:items-start">
          <TextField
            id="project-order"
            label="Display order"
            type="number"
            value={values.displayOrder === null ? '' : String(values.displayOrder)}
            onChange={(value) => {
              const trimmed = value.trim();
              if (trimmed === '') {
                update('displayOrder', null);
              } else {
                const parsed = Number.parseInt(trimmed, 10);
                update('displayOrder', Number.isNaN(parsed) ? null : parsed);
              }
            }}
            error={errorFor(errors, 'displayOrder')}
            hint="Lower numbers appear first. Leave empty to append at the end."
            disabled={saving}
          />
          <CheckboxField
            id="project-featured"
            label="Featured project"
            hint="Shown as the large spotlight card."
            checked={values.featured}
            onChange={(checked) => update('featured', checked)}
            disabled={saving}
          />
          <CheckboxField
            id="project-active"
            label="Published (active)"
            hint="Inactive projects are hidden from visitors."
            checked={values.active}
            onChange={(checked) => update('active', checked)}
            disabled={saving}
          />
        </div>
      </form>
    </Modal>
  );
}

/** Admin project management: paginated list with create / edit / delete. */
export default function ProjectsPanel() {
  const toast = useToast();
  const handleError = useAdminErrorHandler();
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<Project> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Project | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const response = await adminService.listProjects(targetPage, PAGE_SIZE);
        setData(response);
      } catch (err) {
        setError(handleError(err, 'Projects could not be loaded.').message);
      } finally {
        setLoading(false);
      }
    },
    [handleError],
  );

  useEffect(() => {
    void load(page);
  }, [load, page]);

  const confirmDelete = async () => {
    if (!deleting || busy) {
      return;
    }
    setBusy(true);
    try {
      await adminService.deleteProject(deleting.id);
      toast.success(`Deleted “${deleting.name}”.`);
      setDeleting(null);
      const isLastItemOnPage = data !== null && data.content.length === 1 && page > 0;
      if (isLastItemOnPage) {
        setPage(page - 1);
      } else {
        await load(page);
      }
    } catch (err) {
      toast.error(handleError(err, 'The project could not be deleted.').message);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PanelHeader
        title="Projects"
        description="Manage the projects shown on the portfolio. Deactivated projects stay here but are hidden from visitors. PREEMINENT is always displayed last publicly."
        action={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add project
          </button>
        }
      />

      {error && <PanelError message={error} onRetry={() => void load(page)} />}

      {loading && !data ? (
        <PanelLoading label="Loading projects…" />
      ) : data && data.content.length === 0 && !error ? (
        <PanelEmpty
          icon={FolderGit2}
          title="No projects yet"
          description="Create your first project to showcase it on the portfolio."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add project
            </button>
          }
        />
      ) : data ? (
        <>
          <ul className={cn('space-y-3 transition-opacity', loading && 'opacity-60')} aria-busy={loading}>
            {data.content.map((project) => (
              <li key={project.id} className="glass-card flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-white">{project.name}</h3>
                    <span className="chip chip-muted">#{project.displayOrder}</span>
                    {project.featured && (
                      <span className="chip border-amber-300/35 bg-amber-300/10 text-amber-200">Featured</span>
                    )}
                    <span
                      className={cn(
                        'chip',
                        project.active
                          ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200'
                          : 'border-slate-500/35 bg-slate-500/10 text-slate-300',
                      )}
                    >
                      {project.active ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-dim">/{project.slug}</p>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fog">{project.shortDescription}</p>
                  {project.technologies.length > 0 && (
                    <p className="mt-2 font-mono text-[11px] text-sky-300/80">{project.technologies.join(' · ')}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setEditing(project)}
                    aria-label={`Edit ${project.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setDeleting(project)}
                    aria-label={`Delete ${project.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            onChange={setPage}
            disabled={loading}
          />
        </>
      ) : null}

      {editing !== null && (
        <ProjectForm
          project={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(project, created) => {
            setEditing(null);
            toast.success(created ? `Created “${project.name}”.` : `Saved “${project.name}”.`);
            if (created && page !== 0) {
              setPage(0);
            } else {
              void load(page);
            }
          }}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete project?"
        message={`“${deleting?.name ?? ''}” will be permanently removed from the portfolio. This action cannot be undone.`}
        confirmLabel="Delete project"
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

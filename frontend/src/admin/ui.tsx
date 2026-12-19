import type { LucideIcon } from 'lucide-react';
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, Loader2, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';

export function PanelHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-fog">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function PanelLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800/70 bg-slate-950/30 px-4 py-14 text-sm text-fog" role="status">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

export function PanelError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-rose-400/30 bg-rose-400/10 p-5 text-sm text-rose-100">
      <p className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </p>
      {onRetry && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}

export function PanelEmpty({ icon: Icon = Inbox, title, description, action }: { icon?: LucideIcon; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-700/70 bg-slate-950/30 px-4 py-14 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-xl border border-slate-700/60 bg-slate-900/60 text-fog">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-1 text-sm font-semibold text-mist">{title}</p>
      {description && <p className="max-w-sm text-xs leading-relaxed text-dim">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  totalElements,
  onChange,
  disabled = false,
}: {
  page: number;
  totalPages: number;
  totalElements: number;
  onChange: (page: number) => void;
  disabled?: boolean;
}) {
  if (totalElements === 0) {
    return null;
  }
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-fog" aria-label="Pagination">
      <p>
        Page <span className="font-semibold text-mist">{page + 1}</span> of{' '}
        <span className="font-semibold text-mist">{Math.max(1, totalPages)}</span> · {totalElements}{' '}
        {totalElements === 1 ? 'item' : 'items'}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onChange(page - 1)}
          disabled={disabled || page <= 0}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onChange(page + 1)}
          disabled={disabled || page >= totalPages - 1}
          aria-label="Next page"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export function RowActions({ onEdit, onDelete, editLabel = 'Edit', deleteLabel = 'Delete', extra }: { onEdit?: () => void; onDelete?: () => void; editLabel?: string; deleteLabel?: string; extra?: ReactNode }) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
      {extra}
      {onEdit && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onEdit} aria-label={editLabel}>
          {editLabel}
        </button>
      )}
      {onDelete && (
        <button type="button" className="btn btn-danger btn-sm" onClick={onDelete} aria-label={deleteLabel}>
          {deleteLabel}
        </button>
      )}
    </div>
  );
}

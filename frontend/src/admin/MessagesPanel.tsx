import { useCallback, useEffect, useState } from 'react';
import { Inbox, Loader2, Mail, MailOpen, Reply, Trash2 } from 'lucide-react';
import { adminService } from '../services/adminService';
import type { ContactMessage, PageResponse } from '../types';
import { cn } from '../utils/cn';
import { formatDateTime } from '../utils/format';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import { PanelEmpty, PanelError, PanelHeader, PanelLoading, Pagination } from './ui';
import { useAdminErrorHandler } from './useAdminError';

type Filter = 'all' | 'unread' | 'read';

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
];

const PAGE_SIZE = 10;

/** Admin inbox: paginated contact messages with filters, read tracking and deletion. */
export default function MessagesPanel() {
  const toast = useToast();
  const handleError = useAdminErrorHandler();
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<ContactMessage> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<ContactMessage | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (targetFilter: Filter, targetPage: number, quiet = false) => {
      if (!quiet) {
        setLoading(true);
      }
      setError(null);
      try {
        const response = await adminService.listMessages(targetFilter, targetPage, PAGE_SIZE);
        setData(response);
      } catch (err) {
        const message = handleError(err, 'Messages could not be loaded.').message;
        if (quiet) {
          toast.error(message);
        } else {
          setError(message);
        }
      } finally {
        if (!quiet) {
          setLoading(false);
        }
      }
    },
    [handleError, toast],
  );

  useEffect(() => {
    void load(filter, page);
  }, [filter, load, page]);

  const changeFilter = (next: Filter) => {
    if (next === filter) return;
    setFilter(next);
    setPage(0);
  };

  const openMessage = async (item: ContactMessage) => {
    if (openingId !== null) return;
    setOpeningId(item.id);
    try {
      let message = await adminService.getMessage(item.id);
      if (!message.read) {
        message = await adminService.markMessageRead(item.id);
      }
      setSelected(message);
      void load(filter, page, true);
    } catch (err) {
      toast.error(handleError(err, 'The message could not be opened.').message);
    } finally {
      setOpeningId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      await adminService.deleteMessage(deleting.id);
      toast.success('Message deleted.');
      setDeleting(null);
      setSelected(null);
      const isLastItemOnPage = data !== null && data.content.length === 1 && page > 0;
      if (isLastItemOnPage) {
        setPage(page - 1);
      } else {
        await load(filter, page, true);
      }
    } catch (err) {
      toast.error(handleError(err, 'The message could not be deleted.').message);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PanelHeader
        title="Messages"
        description="Contact form submissions from visitors, newest first. Opening a message marks it as read."
        action={
          <div className="flex items-center gap-1 rounded-xl border border-slate-700/60 bg-slate-950/50 p-1" role="group" aria-label="Filter messages">
            {FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => changeFilter(option.value)}
                aria-pressed={filter === option.value}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                  filter === option.value ? 'bg-sky-400/20 text-sky-100' : 'text-fog hover:text-white',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        }
      />

      {error && <PanelError message={error} onRetry={() => void load(filter, page)} />}

      {loading && !data ? (
        <PanelLoading label="Loading messages…" />
      ) : data && data.content.length === 0 && !error ? (
        <PanelEmpty
          icon={Inbox}
          title={filter === 'all' ? 'No messages yet' : filter === 'unread' ? 'No unread messages' : 'No read messages'}
          description={
            filter === 'all'
              ? 'When someone uses the contact form on the portfolio, their message will appear here.'
              : 'Try a different filter to see other messages.'
          }
        />
      ) : data ? (
        <>
          <ul className={cn('space-y-2.5 transition-opacity', loading && 'opacity-60')} aria-busy={loading}>
            {data.content.map((message) => (
              <li key={message.id}>
                <div
                  className={cn(
                    'glass-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between',
                    !message.read && 'border-sky-400/30',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => void openMessage(message)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    aria-label={`Open message from ${message.name}: ${message.subject}`}
                    disabled={openingId === message.id}
                  >
                    <span
                      className={cn(
                        'mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border',
                        message.read
                          ? 'border-slate-700/60 bg-slate-900/60 text-fog'
                          : 'border-sky-400/35 bg-sky-400/10 text-sky-300',
                      )}
                    >
                      {openingId === message.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : message.read ? (
                        <MailOpen className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Mail className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className={cn('text-sm text-white', message.read ? 'font-medium' : 'font-semibold')}>
                          {message.name}
                        </span>
                        {!message.read && (
                          <span className="rounded-full bg-sky-400/20 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-200">
                            Unread
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-dim">{formatDateTime(message.createdAt)}</span>
                      </span>
                      <span className="mt-1 block truncate text-sm font-medium text-slate-200">{message.subject}</span>
                      <span className="mt-0.5 block truncate text-xs text-dim">{message.message}</span>
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => void openMessage(message)}
                      disabled={openingId === message.id}
                    >
                      Read
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setDeleting(message)}
                      aria-label={`Delete message from ${message.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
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

      {/* Message detail */}
      <Modal
        open={selected !== null}
        title={selected?.subject ?? ''}
        description={selected ? `From ${selected.name} · ${formatDateTime(selected.createdAt)}` : undefined}
        onClose={() => setSelected(null)}
        size="lg"
        footer={
          selected && (
            <>
              {deleting?.id === selected.id ? (
                <button type="button" className="btn btn-danger btn-sm" disabled={busy}>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Deleting…
                </button>
              ) : (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(selected)}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              )}
              <a
                href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                className="btn btn-ghost btn-sm"
              >
                <Reply className="h-3.5 w-3.5" aria-hidden="true" />
                Reply by email
              </a>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setSelected(null)}>
                Close
              </button>
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-700/50 bg-slate-950/40 p-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-dim">From</dt>
                <dd className="mt-0.5 text-sm font-medium text-mist">{selected.name}</dd>
              </div>
              <div className="rounded-xl border border-slate-700/50 bg-slate-950/40 p-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-dim">Email</dt>
                <dd className="mt-0.5 truncate text-sm font-medium text-sky-300">
                  <a href={`mailto:${selected.email}`} className="hover:underline">
                    {selected.email}
                  </a>
                </dd>
              </div>
            </dl>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-dim">Message</p>
              <p className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-700/50 bg-slate-950/40 p-4 text-sm leading-relaxed text-slate-200">
                {selected.message}
              </p>
            </div>
            <p className="font-mono text-[11px] text-dim">
              Status: {selected.read ? 'Read' : 'Unread'} · Received {formatDateTime(selected.createdAt)}
            </p>
          </div>
        )}
      </Modal>

      {/* Delete confirmation — positioned above the detail modal when both are open */}
      <div className="relative z-[110]">
        <ConfirmDialog
          open={deleting !== null}
          title="Delete message?"
          message={`The message “${deleting?.subject ?? ''}” from ${deleting?.name ?? 'a visitor'} will be permanently deleted.`}
          confirmLabel="Delete message"
          busy={busy}
          onConfirm={() => void confirmDelete()}
          onClose={() => setDeleting(null)}
        />
      </div>
    </div>
  );
}

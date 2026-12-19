import { CloudOff, DatabaseZap, RefreshCw } from 'lucide-react';
import type { DataSource } from '../../types';
import { formatDateTime } from '../../utils/format';

interface OfflineBannerProps {
  source: DataSource;
  cachedAt?: number;
  onRetry: () => void;
  retrying?: boolean;
}

/**
 * Honest data-origin banner. It only appears when the portfolio is NOT showing live
 * API data: cached data is labelled with its timestamp, and the bundled snapshot is
 * labelled as such. Live data never shows a banner.
 */
export default function OfflineBanner({ source, cachedAt, onRetry, retrying = false }: OfflineBannerProps) {
  if (source === 'network') {
    return null;
  }
  const isOffline = source === 'offline';
  return (
    <div
      role="status"
      data-testid="offline-banner"
      className="border-b border-amber-400/25 bg-amber-500/10 text-amber-100"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="flex items-start gap-2 leading-relaxed sm:items-center">
          {isOffline ? (
            <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-300 sm:mt-0" aria-hidden="true" />
          ) : (
            <DatabaseZap className="mt-0.5 h-4 w-4 shrink-0 text-amber-300 sm:mt-0" aria-hidden="true" />
          )}
          <span>
            {isOffline ? (
              <>
                <strong className="font-semibold">Offline snapshot — live service unreachable.</strong> You are
                viewing bundled reference content, not live API data. Messages cannot be sent right now.
              </>
            ) : (
              <>
                <strong className="font-semibold">Cached data — live service unreachable.</strong> Showing the last
                successful API response
                {cachedAt ? ` from ${formatDateTime(cachedAt)}` : ''}. This may be out of date.
              </>
            )}
          </span>
        </p>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-amber-300/35 px-2.5 py-1.5 font-medium text-amber-100 transition hover:bg-amber-300/15 disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={retrying ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} aria-hidden="true" />
          {retrying ? 'Reconnecting…' : 'Retry live data'}
        </button>
      </div>
    </div>
  );
}

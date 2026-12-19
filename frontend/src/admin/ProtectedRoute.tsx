import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Route guard for admin pages. While the session is being verified a neutral loading
 * screen is shown; anonymous visitors are redirected to the login page and returned
 * to the requested admin URL afterwards.
 */
export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center" role="status" aria-live="polite">
        <span className="grid h-12 w-12 place-items-center rounded-2xl border border-sky-400/30 bg-sky-400/10 text-sky-300">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="flex items-center gap-2 text-sm text-fog">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Verifying admin session…
        </p>
      </div>
    );
  }

  if (status !== 'authenticated') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}

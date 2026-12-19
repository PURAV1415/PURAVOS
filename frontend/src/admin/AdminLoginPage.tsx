import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../services/api';
import BackgroundFx from '../components/layout/BackgroundFx';

const USERNAME_RE = /^[A-Za-z0-9._-]{3,60}$/;

/**
 * Admin login page. Authenticates against the session-based admin API; on success the
 * browser holds only an HttpOnly session cookie (no tokens or credentials in storage).
 */
export default function AdminLoginPage() {
  const { user, status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromState = (location.state as { from?: string } | null)?.from;
  const redirectTo = fromState && fromState.startsWith('/admin') && fromState !== '/admin/login' ? fromState : '/admin/dashboard';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const usernameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === 'anonymous') {
      usernameRef.current?.focus();
    }
  }, [status]);

  if (status === 'authenticated' && user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) {
      return;
    }
    const nextErrors: { username?: string; password?: string } = {};
    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      nextErrors.username = 'Username is required.';
    } else if (!USERNAME_RE.test(trimmedUsername)) {
      nextErrors.username = 'Username may contain letters, numbers, dots, underscores and hyphens (3–60 characters).';
    }
    if (!password) {
      nextErrors.password = 'Password is required.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await login(trimmedUsername, password);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      if (fieldErrors.username || fieldErrors.password) {
        setErrors({ username: fieldErrors.username, password: fieldErrors.password });
      }
      setFormError(getErrorMessage(error, 'Sign in failed. Please try again.'));
      setPassword('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      <BackgroundFx />

      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-5 inline-flex items-center gap-2 text-sm text-fog transition hover:text-sky-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to portfolio
        </Link>

        <div className="glass-card overflow-hidden shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between border-b border-slate-700/50 bg-slate-950/50 px-5 py-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" aria-hidden="true" />
            </div>
            <span className="font-mono text-[11px] tracking-wider text-dim">admin.auth — secure session</span>
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl border border-sky-400/30 bg-sky-400/10 text-sky-300">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white">Admin Sign In</h1>
                <p className="text-sm text-fog">PURAV.OS control panel</p>
              </div>
            </div>

            <p className="mt-4 rounded-xl border border-slate-700/50 bg-slate-950/40 p-3 text-xs leading-relaxed text-fog">
              This area is restricted to the portfolio administrator. Access is protected by a server-side session
              stored in an HttpOnly cookie, with CSRF protection on every state-changing request.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate aria-label="Admin sign in">
              {formError && (
                <p
                  role="alert"
                  data-testid="login-error"
                  className="rounded-lg border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-100"
                >
                  {formError}
                </p>
              )}

              <div>
                <label htmlFor="admin-username" className="field-label">
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" aria-hidden="true" />
                  <input
                    ref={usernameRef}
                    id="admin-username"
                    name="username"
                    type="text"
                    className="field-input pl-9"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="Administrator username"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={submitting}
                    aria-invalid={errors.username ? 'true' : undefined}
                    aria-describedby={errors.username ? 'admin-username-error' : undefined}
                  />
                </div>
                {errors.username && (
                  <p id="admin-username-error" className="field-error" role="alert">
                    {errors.username}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="admin-password" className="field-label">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" aria-hidden="true" />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="field-input pl-9 pr-10"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Password"
                    autoComplete="current-password"
                    disabled={submitting}
                    aria-invalid={errors.password ? 'true' : undefined}
                    aria-describedby={errors.password ? 'admin-password-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-dim transition hover:text-white"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
                {errors.password && (
                  <p id="admin-password-error" className="field-error" role="alert">
                    {errors.password}
                  </p>
                )}
              </div>

              <button type="submit" className="btn btn-primary w-full" disabled={submitting || status === 'loading'}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Signing in…
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Sign in
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center font-mono text-[11px] leading-relaxed text-dim">
              Forgot your password? Ask the project owner to reset it via the server environment.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

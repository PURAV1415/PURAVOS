import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { authService } from '../services/authService';
import { adminService } from '../services/adminService';
import { apiError } from '../test/utils';
import type { DashboardStats } from '../types';

vi.mock('../services/authService', () => ({
  authService: { login: vi.fn(), logout: vi.fn(), me: vi.fn() },
}));

vi.mock('../services/adminService', () => ({
  adminService: {
    getStats: vi.fn(),
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    listProjects: vi.fn(),
    getProject: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
    deleteProject: vi.fn(),
    listSkills: vi.fn(),
    createSkill: vi.fn(),
    updateSkill: vi.fn(),
    deleteSkill: vi.fn(),
    listExperiences: vi.fn(),
    createExperience: vi.fn(),
    updateExperience: vi.fn(),
    deleteExperience: vi.fn(),
    listAchievements: vi.fn(),
    createAchievement: vi.fn(),
    updateAchievement: vi.fn(),
    deleteAchievement: vi.fn(),
    listMessages: vi.fn(),
    getMessage: vi.fn(),
    markMessageRead: vi.fn(),
    deleteMessage: vi.fn(),
  },
}));

const mockedAuth = vi.mocked(authService);
const mockedAdmin = vi.mocked(adminService);

const ADMIN = { id: 1, username: 'purav_admin', role: 'ADMIN' };
const STATS: DashboardStats = {
  totalProjects: 5,
  activeProjects: 5,
  totalSkills: 12,
  totalExperiences: 3,
  totalAchievements: 3,
  totalMessages: 0,
  unreadMessages: 0,
};

function renderAt(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Admin authentication flow', () => {
  beforeEach(() => {
    mockedAuth.me.mockRejectedValue(apiError(401, 'Authentication required.'));
    mockedAuth.login.mockReset();
    mockedAuth.logout.mockReset();
    mockedAdmin.getStats.mockResolvedValue(STATS);
  });

  it('redirects anonymous visitors from the dashboard to the login page', async () => {
    renderAt('/admin/dashboard');
    expect(screen.getByRole('status')).toHaveTextContent('Verifying admin session…');

    expect(await screen.findByRole('heading', { name: 'Admin Sign In' })).toBeInTheDocument();
    expect(mockedAuth.me).toHaveBeenCalledTimes(1);
    expect(mockedAdmin.getStats).not.toHaveBeenCalled();
    // No credentials are stored client-side.
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('validates the form before calling the API', async () => {
    const user = userEvent.setup();
    renderAt('/admin/login');
    const submit = await screen.findByRole('button', { name: /Sign in/i });
    await waitFor(() => expect(submit).toBeEnabled());

    await user.click(submit);
    expect(await screen.findByText('Username is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(mockedAuth.login).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Username'), 'ab');
    await user.click(submit);
    expect(
      await screen.findByText('Username may contain letters, numbers, dots, underscores and hyphens (3–60 characters).'),
    ).toBeInTheDocument();
    expect(mockedAuth.login).not.toHaveBeenCalled();
  });

  it('shows the server error, clears the password and never claims rate limiting when credentials are rejected', async () => {
    const user = userEvent.setup();
    mockedAuth.login.mockRejectedValueOnce(apiError(401, 'Invalid username or password.'));
    renderAt('/admin/login');

    const username = await screen.findByLabelText('Username');
    await waitFor(() => expect(username).toBeEnabled());
    await user.type(username, 'purav_admin');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));

    expect(await screen.findByTestId('login-error')).toHaveTextContent('Invalid username or password.');
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(mockedAuth.login).toHaveBeenCalledWith('purav_admin', 'wrong-password');
    expect(screen.getByRole('heading', { name: 'Admin Sign In' })).toBeInTheDocument();

    // The page copy stays free of static rate-limit claims; throttling is server-side and
    // only surfaced when the API responds with 429 (see the dedicated test below).
    expect(document.body.textContent).not.toMatch(/rate[- ]?limit/i);
  });

  it('surfaces the server throttling message when sign-in is rate limited', async () => {
    const user = userEvent.setup();
    mockedAuth.login.mockRejectedValueOnce(apiError(429, 'Too many sign-in attempts. Please try again later.'));
    renderAt('/admin/login');

    const username = await screen.findByLabelText('Username');
    await waitFor(() => expect(username).toBeEnabled());
    await user.type(username, 'purav_admin');
    await user.type(screen.getByLabelText('Password'), 'UnitTest#Pass123');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));

    expect(await screen.findByTestId('login-error')).toHaveTextContent(
      'Too many sign-in attempts. Please try again later.',
    );
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(screen.getByRole('heading', { name: 'Admin Sign In' })).toBeInTheDocument();
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    renderAt('/admin/login');
    const password = await screen.findByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('signs in with trimmed credentials and lands on the dashboard', async () => {
    const user = userEvent.setup();
    mockedAuth.login.mockResolvedValueOnce(ADMIN);
    renderAt('/admin/login');

    const username = await screen.findByLabelText('Username');
    await waitFor(() => expect(username).toBeEnabled());
    await user.type(username, '  purav_admin  ');
    await user.type(screen.getByLabelText('Password'), 'UnitTest#Pass123');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));

    expect(await screen.findByRole('heading', { name: 'Welcome back, purav_admin.' })).toBeInTheDocument();
    expect(mockedAuth.login).toHaveBeenCalledWith('purav_admin', 'UnitTest#Pass123');
    expect(await screen.findByText('Overview')).toBeInTheDocument();
    expect(await screen.findByText('Unread messages')).toBeInTheDocument();
  });

  it('sends an already-authenticated visitor straight to the dashboard', async () => {
    mockedAuth.me.mockReset();
    mockedAuth.me.mockResolvedValue(ADMIN);
    renderAt('/admin/login');

    expect(await screen.findByRole('heading', { name: 'Welcome back, purav_admin.' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Admin Sign In' })).not.toBeInTheDocument();
  });

  it('redirects /admin to the dashboard route', async () => {
    renderAt('/admin');
    expect(await screen.findByRole('heading', { name: 'Admin Sign In' })).toBeInTheDocument();
  });

  it('shows a friendly message when the service is unreachable during sign in', async () => {
    const user = userEvent.setup();
    mockedAuth.login.mockRejectedValueOnce(new Error('Network Error'));
    renderAt('/admin/login');

    const username = await screen.findByLabelText('Username');
    await waitFor(() => expect(username).toBeEnabled());
    await user.type(username, 'purav_admin');
    await user.type(screen.getByLabelText('Password'), 'UnitTest#Pass123');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));

    expect(await screen.findByTestId('login-error')).toHaveTextContent('Network Error');
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });
});

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { authService } from '../services/authService';
import { adminService } from '../services/adminService';
import { apiError } from '../test/utils';
import {
  OFFLINE_ACHIEVEMENTS,
  OFFLINE_EXPERIENCES,
  OFFLINE_PROFILE,
  OFFLINE_PROJECTS,
  OFFLINE_SKILLS,
} from '../utils/offlineSnapshot';
import type { ContactMessage, DashboardStats, PageResponse, Project, Skill } from '../types';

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
  activeProjects: 4,
  totalSkills: 12,
  totalExperiences: 4,
  totalAchievements: 4,
  totalMessages: 3,
  unreadMessages: 2,
};

const PROJECT_PAGE: PageResponse<Project> = {
  content: OFFLINE_PROJECTS,
  page: 0,
  size: 8,
  totalElements: OFFLINE_PROJECTS.length,
  totalPages: 1,
  first: true,
  last: true,
};

const UNREAD_MESSAGE: ContactMessage = {
  id: 7,
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  subject: 'Collaboration idea',
  message: 'I would love to collaborate on a new project with you.',
  createdAt: '2026-12-19T10:00:00Z',
  read: false,
};

const MESSAGE_PAGE: PageResponse<ContactMessage> = {
  content: [UNREAD_MESSAGE],
  page: 0,
  size: 10,
  totalElements: 1,
  totalPages: 1,
  first: true,
  last: true,
};

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/admin/dashboard']}>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

/** Renders the dashboard with an authenticated session and waits for the overview. */
async function setupDashboard() {
  mockedAuth.me.mockResolvedValue(ADMIN);
  const user = userEvent.setup();
  renderDashboard();
  await screen.findByRole('heading', { name: 'Welcome back, purav_admin.' });
  return { user };
}

async function openTab(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('button', { name }));
}

describe('Admin dashboard', () => {
  beforeEach(() => {
    mockedAuth.me.mockReset();
    mockedAuth.logout.mockReset();
    mockedAuth.logout.mockResolvedValue(undefined);
    mockedAdmin.getStats.mockReset();
    mockedAdmin.getStats.mockResolvedValue(STATS);
    mockedAdmin.listProjects.mockReset();
    mockedAdmin.listProjects.mockResolvedValue(PROJECT_PAGE);
    mockedAdmin.createProject.mockReset();
    mockedAdmin.updateProject.mockReset();
    mockedAdmin.deleteProject.mockReset();
    mockedAdmin.deleteProject.mockResolvedValue(undefined);
    mockedAdmin.listSkills.mockReset();
    mockedAdmin.listSkills.mockResolvedValue(OFFLINE_SKILLS);
    mockedAdmin.createSkill.mockReset();
    mockedAdmin.deleteSkill.mockReset();
    mockedAdmin.deleteSkill.mockResolvedValue(undefined);
    mockedAdmin.listExperiences.mockReset();
    mockedAdmin.listExperiences.mockResolvedValue(OFFLINE_EXPERIENCES);
    mockedAdmin.listAchievements.mockReset();
    mockedAdmin.listAchievements.mockResolvedValue(OFFLINE_ACHIEVEMENTS);
    mockedAdmin.listMessages.mockReset();
    mockedAdmin.listMessages.mockResolvedValue(MESSAGE_PAGE);
    mockedAdmin.getMessage.mockReset();
    mockedAdmin.markMessageRead.mockReset();
    mockedAdmin.deleteMessage.mockReset();
    mockedAdmin.deleteMessage.mockResolvedValue(undefined);
    mockedAdmin.getProfile.mockReset();
    mockedAdmin.getProfile.mockResolvedValue(OFFLINE_PROFILE);
    mockedAdmin.updateProfile.mockReset();
  });

  it('shows live statistics, quick actions and navigates between panels', async () => {
    const { user } = await setupDashboard();

    expect(screen.getByText('4 published · 1 hidden')).toBeInTheDocument();
    expect(screen.getByText('2 to review')).toBeInTheDocument();
    expect(screen.getByText('3 total received')).toBeInTheDocument();
    expect(mockedAdmin.getStats).toHaveBeenCalledTimes(1);

    // Quick action navigates to the profile panel.
    await user.click(screen.getByRole('button', { name: /Update your profile/i }));
    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();

    // Sidebar navigation switches to projects and loads them from the API.
    await openTab(user, 'Projects');
    expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
    expect(await screen.findByText('SyllabusAce')).toBeInTheDocument();
    expect(mockedAdmin.listProjects).toHaveBeenCalledWith(0, 8);
  });

  it('creates, edits and deletes projects through real API calls', async () => {
    const { user } = await setupDashboard();
    await openTab(user, 'Projects');
    await screen.findByText('SyllabusAce');

    // ---- Create -----------------------------------------------------------
    const created: Project = {
      ...OFFLINE_PROJECTS[1],
      id: 99,
      name: 'New Tool',
      slug: 'new-tool',
      technologies: ['Java', 'MySQL'],
      githubUrl: null,
    };
    mockedAdmin.createProject.mockResolvedValueOnce(created);

    await user.click(screen.getByRole('button', { name: 'Add project' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/^Name/), 'New Tool');
    // The slug is derived from the name until the admin edits it manually.
    expect(within(dialog).getByLabelText(/^Slug/)).toHaveValue('new-tool');
    await user.type(within(dialog).getByLabelText(/^Short description/), 'A short summary of the new tool.');
    await user.type(within(dialog).getByLabelText(/^Full description/), 'A much longer description of what the tool does.');
    await user.type(within(dialog).getByLabelText(/^Technologies/), 'Java, MySQL, Java');
    await user.click(within(dialog).getByRole('button', { name: 'Create project' }));

    await waitFor(() => expect(mockedAdmin.createProject).toHaveBeenCalledTimes(1));
    expect(mockedAdmin.createProject).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'New Tool',
        slug: 'new-tool',
        shortDescription: 'A short summary of the new tool.',
        fullDescription: 'A much longer description of what the tool does.',
        technologies: ['Java', 'MySQL'],
        githubUrl: null,
        demoUrl: null,
        imageUrl: null,
        featured: false,
        displayOrder: null,
        active: true,
        problemStatement: null,
        personalContribution: null,
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('Created “New Tool”.')).toBeInTheDocument();
    await waitFor(() => expect(mockedAdmin.listProjects).toHaveBeenCalledTimes(2));

    // ---- Edit -------------------------------------------------------------
    const edited: Project = { ...OFFLINE_PROJECTS[0], name: 'SyllabusAce Plus' };
    mockedAdmin.updateProject.mockResolvedValueOnce(edited);

    await user.click(screen.getByRole('button', { name: 'Edit SyllabusAce' }));
    const editDialog = await screen.findByRole('dialog');
    expect(within(editDialog).getByLabelText(/^Slug/)).toHaveValue('syllabusace');
    const nameInput = within(editDialog).getByLabelText(/^Name/);
    await user.clear(nameInput);
    await user.type(nameInput, 'SyllabusAce Plus');
    // Editing the name of an existing project must not silently change its slug.
    expect(within(editDialog).getByLabelText(/^Slug/)).toHaveValue('syllabusace');
    await user.click(within(editDialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(mockedAdmin.updateProject).toHaveBeenCalledTimes(1));
    expect(mockedAdmin.updateProject).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        name: 'SyllabusAce Plus',
        slug: 'syllabusace',
        technologies: OFFLINE_PROJECTS[0].technologies,
        featured: true,
        active: true,
      }),
    );

    // ---- Server-side validation errors are mapped back onto the form ------
    mockedAdmin.updateProject.mockRejectedValueOnce(
      apiError(400, 'Validation failed.', { shortDescription: 'Short description is required.' }),
    );
    await user.click(await screen.findByRole('button', { name: 'Edit SyllabusAce' }));
    const invalidDialog = await screen.findByRole('dialog');
    await user.click(within(invalidDialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(invalidDialog).findByText('Short description is required.')).toBeInTheDocument();
    // Both the form-level error and the field error are announced as alerts.
    expect(within(invalidDialog).getAllByRole('alert').map((node) => node.textContent)).toEqual(
      expect.arrayContaining(['Validation failed.', 'Short description is required.']),
    );
    await user.click(within(invalidDialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // ---- Delete -----------------------------------------------------------
    await user.click(screen.getByRole('button', { name: 'Delete PREEMINENT' }));
    const confirm = await screen.findByRole('dialog');
    expect(confirm).toHaveTextContent('“PREEMINENT” will be permanently removed from the portfolio.');
    await user.click(within(confirm).getByRole('button', { name: 'Delete project' }));

    await waitFor(() => expect(mockedAdmin.deleteProject).toHaveBeenCalledWith(5));
    expect(await screen.findByText('Deleted “PREEMINENT”.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('does not delete a project when the confirmation is cancelled', async () => {
    const { user } = await setupDashboard();
    await openTab(user, 'Projects');
    await screen.findByText('SyllabusAce');

    await user.click(screen.getByRole('button', { name: 'Delete ArguMentor AI' }));
    const confirm = await screen.findByRole('dialog');
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockedAdmin.deleteProject).not.toHaveBeenCalled();
  });

  it('manages skills grouped by category and adds a new one', async () => {
    const { user } = await setupDashboard();
    await openTab(user, 'Skills');

    const programming = await screen.findByRole('region', { name: 'Programming' });
    expect(within(programming).getByText('Java')).toBeInTheDocument();

    const created: Skill = {
      id: 77,
      name: 'Rust',
      category: 'PROGRAMMING',
      categoryLabel: 'Programming',
      displayOrder: 13,
      icon: null,
      active: true,
    };
    mockedAdmin.createSkill.mockResolvedValueOnce(created);

    await user.click(screen.getByRole('button', { name: 'Add skill' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/^Name/), 'Rust');
    await user.selectOptions(within(dialog).getByLabelText(/^Category/), 'PROGRAMMING');
    await user.click(within(dialog).getByRole('button', { name: 'Add skill' }));

    await waitFor(() =>
      expect(mockedAdmin.createSkill).toHaveBeenCalledWith({
        name: 'Rust',
        category: 'PROGRAMMING',
        icon: null,
        displayOrder: null,
        active: true,
      }),
    );
    expect(await screen.findByText('Added “Rust”.')).toBeInTheDocument();
    await waitFor(() => expect(mockedAdmin.listSkills).toHaveBeenCalledTimes(2));

    // Delete an existing skill.
    mockedAdmin.deleteSkill.mockResolvedValueOnce(undefined);
    await user.click(screen.getByRole('button', { name: 'Delete Java' }));
    const confirm = await screen.findByRole('dialog');
    await user.click(within(confirm).getByRole('button', { name: 'Delete skill' }));
    const java = OFFLINE_SKILLS.find((skill) => skill.name === 'Java');
    expect(java).toBeDefined();
    await waitFor(() => expect(mockedAdmin.deleteSkill).toHaveBeenCalledWith(java!.id));
  });

  it('lists experience and achievements from the API', async () => {
    const { user } = await setupDashboard();

    await openTab(user, 'Experience');
    expect(await screen.findByText('NSS Vice President')).toBeInTheDocument();
    expect(mockedAdmin.listExperiences).toHaveBeenCalledTimes(1);

    await openTab(user, 'Achievements');
    expect(await screen.findByText('3rd Prize – Frost AI')).toBeInTheDocument();
    expect(mockedAdmin.listAchievements).toHaveBeenCalledTimes(1);
  });

  it('opens an unread message (marking it read), shows its content and deletes it', async () => {
    const { user } = await setupDashboard();
    await openTab(user, 'Messages');

    expect(await screen.findByText('Collaboration idea')).toBeInTheDocument();
    // "Unread" appears once as the filter button and once as the row badge.
    expect(screen.getAllByText('Unread')).toHaveLength(2);
    expect(mockedAdmin.listMessages).toHaveBeenCalledWith('all', 0, 10);

    mockedAdmin.getMessage.mockResolvedValueOnce(UNREAD_MESSAGE);
    mockedAdmin.markMessageRead.mockResolvedValueOnce({ ...UNREAD_MESSAGE, read: true });

    // "Read" is also the name of a filter button, so target the button inside the message row.
    const row = screen.getByRole('button', { name: /Open message from Ada Lovelace/ }).closest('li');
    expect(row).not.toBeNull();
    await user.click(within(row as HTMLElement).getByRole('button', { name: 'Read' }));

    await waitFor(() => expect(mockedAdmin.getMessage).toHaveBeenCalledWith(7));
    await waitFor(() => expect(mockedAdmin.markMessageRead).toHaveBeenCalledWith(7));

    const detail = await screen.findByRole('dialog');
    expect(within(detail).getByText('I would love to collaborate on a new project with you.')).toBeInTheDocument();
    expect(within(detail).getByRole('link', { name: 'ada@example.com' })).toHaveAttribute('href', 'mailto:ada@example.com');
    expect(within(detail).getByRole('link', { name: /Reply by email/ })).toHaveAttribute(
      'href',
      'mailto:ada@example.com?subject=Re%3A%20Collaboration%20idea',
    );

    // Delete from the detail view → confirmation sits above it.
    mockedAdmin.deleteMessage.mockResolvedValueOnce(undefined);
    await user.click(within(detail).getByRole('button', { name: 'Delete' }));
    const confirm = await screen.findByRole('dialog', { name: 'Delete message?' });
    expect(confirm).toHaveTextContent('The message “Collaboration idea” from Ada Lovelace will be permanently deleted.');
    await user.click(within(confirm).getByRole('button', { name: 'Delete message' }));

    await waitFor(() => expect(mockedAdmin.deleteMessage).toHaveBeenCalledWith(7));
    expect(await screen.findByText('Message deleted.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('switches the message filter and requests the matching page', async () => {
    const { user } = await setupDashboard();
    await openTab(user, 'Messages');
    await screen.findByText('Collaboration idea');

    mockedAdmin.listMessages.mockResolvedValueOnce({ ...MESSAGE_PAGE, content: [], totalElements: 0 });
    await user.click(screen.getByRole('button', { name: 'Unread' }));

    await waitFor(() => expect(mockedAdmin.listMessages).toHaveBeenLastCalledWith('unread', 0, 10));
    expect(await screen.findByText('No unread messages')).toBeInTheDocument();
  });

  it('only enables Save when the profile form is dirty and sends trimmed values', async () => {
    const { user } = await setupDashboard();
    await openTab(user, 'Profile');

    const nameInput = await screen.findByLabelText(/^Full name/);
    expect(nameInput).toHaveValue('Purav M Asher');
    const save = screen.getByRole('button', { name: 'Save profile' });
    expect(save).toBeDisabled();
    expect(screen.getByText('All changes are saved.')).toBeInTheDocument();

    await user.clear(nameInput);
    await user.type(nameInput, '  Purav M. Asher  ');
    expect(save).toBeEnabled();
    expect(screen.getByText('You have unsaved changes.')).toBeInTheDocument();

    mockedAdmin.updateProfile.mockResolvedValueOnce({ ...OFFLINE_PROFILE, name: 'Purav M. Asher' });
    await user.click(save);

    await waitFor(() => expect(mockedAdmin.updateProfile).toHaveBeenCalledTimes(1));
    expect(mockedAdmin.updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Purav M. Asher',
        email: OFFLINE_PROFILE.email,
        photoUrl: null,
      }),
    );
    expect(await screen.findByText('Profile saved. Public pages will show the update immediately.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save profile' })).toBeDisabled());
  });

  it('signs out, clears the session on the server and returns to the login page', async () => {
    const { user } = await setupDashboard();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(mockedAuth.logout).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('heading', { name: 'Admin Sign In' })).toBeInTheDocument();
  });

  it('returns to the login page when the server reports the session has expired (401)', async () => {
    mockedAuth.me.mockResolvedValue(ADMIN);
    mockedAdmin.getStats.mockRejectedValueOnce(apiError(401, 'Authentication required.'));
    renderDashboard();

    expect(await screen.findByRole('heading', { name: 'Admin Sign In' })).toBeInTheDocument();
    expect(mockedAdmin.getStats).toHaveBeenCalledTimes(1);
  });
});

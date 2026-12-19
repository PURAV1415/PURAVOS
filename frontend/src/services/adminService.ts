import { api } from './api';
import type {
  Achievement,
  AchievementPayload,
  ContactMessage,
  DashboardStats,
  Experience,
  ExperiencePayload,
  PageResponse,
  Profile,
  ProfilePayload,
  Project,
  ProjectPayload,
  Skill,
  SkillPayload,
} from '../types';

/** Authenticated admin API. Every mutation automatically carries the CSRF header. */
export const adminService = {
  // Dashboard ---------------------------------------------------------------
  async getStats(): Promise<DashboardStats> {
    const response = await api.get<DashboardStats>('/admin/dashboard/stats');
    return response.data;
  },

  // Profile -----------------------------------------------------------------
  async getProfile(): Promise<Profile> {
    const response = await api.get<Profile>('/admin/profile');
    return response.data;
  },
  async updateProfile(payload: ProfilePayload): Promise<Profile> {
    const response = await api.put<Profile>('/admin/profile', payload);
    return response.data;
  },

  // Projects ----------------------------------------------------------------
  async listProjects(page = 0, size = 20): Promise<PageResponse<Project>> {
    const response = await api.get<PageResponse<Project>>('/admin/projects', { params: { page, size } });
    return response.data;
  },
  async getProject(id: number): Promise<Project> {
    const response = await api.get<Project>(`/admin/projects/${id}`);
    return response.data;
  },
  async createProject(payload: ProjectPayload): Promise<Project> {
    const response = await api.post<Project>('/admin/projects', payload);
    return response.data;
  },
  async updateProject(id: number, payload: ProjectPayload): Promise<Project> {
    const response = await api.put<Project>(`/admin/projects/${id}`, payload);
    return response.data;
  },
  async deleteProject(id: number): Promise<void> {
    await api.delete(`/admin/projects/${id}`);
  },

  // Skills ------------------------------------------------------------------
  async listSkills(): Promise<Skill[]> {
    const response = await api.get<Skill[]>('/admin/skills');
    return response.data;
  },
  async createSkill(payload: SkillPayload): Promise<Skill> {
    const response = await api.post<Skill>('/admin/skills', payload);
    return response.data;
  },
  async updateSkill(id: number, payload: SkillPayload): Promise<Skill> {
    const response = await api.put<Skill>(`/admin/skills/${id}`, payload);
    return response.data;
  },
  async deleteSkill(id: number): Promise<void> {
    await api.delete(`/admin/skills/${id}`);
  },

  // Experience --------------------------------------------------------------
  async listExperiences(): Promise<Experience[]> {
    const response = await api.get<Experience[]>('/admin/experience');
    return response.data;
  },
  async createExperience(payload: ExperiencePayload): Promise<Experience> {
    const response = await api.post<Experience>('/admin/experience', payload);
    return response.data;
  },
  async updateExperience(id: number, payload: ExperiencePayload): Promise<Experience> {
    const response = await api.put<Experience>(`/admin/experience/${id}`, payload);
    return response.data;
  },
  async deleteExperience(id: number): Promise<void> {
    await api.delete(`/admin/experience/${id}`);
  },

  // Achievements ------------------------------------------------------------
  async listAchievements(): Promise<Achievement[]> {
    const response = await api.get<Achievement[]>('/admin/achievements');
    return response.data;
  },
  async createAchievement(payload: AchievementPayload): Promise<Achievement> {
    const response = await api.post<Achievement>('/admin/achievements', payload);
    return response.data;
  },
  async updateAchievement(id: number, payload: AchievementPayload): Promise<Achievement> {
    const response = await api.put<Achievement>(`/admin/achievements/${id}`, payload);
    return response.data;
  },
  async deleteAchievement(id: number): Promise<void> {
    await api.delete(`/admin/achievements/${id}`);
  },

  // Contact messages --------------------------------------------------------
  async listMessages(filter: 'all' | 'unread' | 'read', page = 0, size = 10): Promise<PageResponse<ContactMessage>> {
    const response = await api.get<PageResponse<ContactMessage>>('/admin/messages', {
      params: { filter, page, size },
    });
    return response.data;
  },
  async getMessage(id: number): Promise<ContactMessage> {
    const response = await api.get<ContactMessage>(`/admin/messages/${id}`);
    return response.data;
  },
  async markMessageRead(id: number): Promise<ContactMessage> {
    const response = await api.patch<ContactMessage>(`/admin/messages/${id}/read`);
    return response.data;
  },
  async deleteMessage(id: number): Promise<void> {
    await api.delete(`/admin/messages/${id}`);
  },
};

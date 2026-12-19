// ---------------------------------------------------------------------------
// Shared domain and API types for PURAV.OS
// ---------------------------------------------------------------------------

export type SkillCategory = 'PROGRAMMING' | 'FRONTEND' | 'BACKEND' | 'TOOLS';

export type ExperienceType = 'LEADERSHIP' | 'TRAINING';

export interface Profile {
  id: number;
  name: string;
  headline: string;
  identity: string;
  tagline: string;
  heroDescription: string;
  philosophy: string;
  aboutText: string;
  education: string;
  college: string;
  location: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  photoUrl: string | null;
  updatedAt: string;
}

export interface Skill {
  id: number;
  name: string;
  category: SkillCategory;
  categoryLabel: string;
  displayOrder: number;
  icon: string | null;
  active: boolean;
}

export interface Project {
  id: number;
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  problemStatement: string | null;
  personalContribution: string | null;
  technologies: string[];
  githubUrl: string | null;
  demoUrl: string | null;
  imageUrl: string | null;
  featured: boolean;
  displayOrder: number;
  active: boolean;
}

export interface Experience {
  id: number;
  title: string;
  organization: string | null;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  type: ExperienceType;
  displayOrder: number;
}

export interface Achievement {
  id: number;
  title: string;
  organization: string | null;
  description: string | null;
  date: string | null;
  displayOrder: number;
}

export interface ContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactMessage extends ContactPayload {
  id: number;
  createdAt: string;
  read: boolean;
}

export interface AdminUser {
  id: number;
  username: string;
  role: string;
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalSkills: number;
  totalExperiences: number;
  totalAchievements: number;
  totalMessages: number;
  unreadMessages: number;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Admin write payloads
// ---------------------------------------------------------------------------

export interface ProfilePayload {
  name: string;
  headline: string;
  identity: string;
  tagline: string;
  heroDescription: string;
  philosophy: string;
  aboutText: string;
  education: string;
  college: string;
  location: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  photoUrl: string | null;
}

export interface SkillPayload {
  name: string;
  category: SkillCategory;
  icon: string | null;
  displayOrder: number | null;
  active: boolean;
}

export interface ProjectPayload {
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  problemStatement: string | null;
  personalContribution: string | null;
  technologies: string[];
  githubUrl: string | null;
  demoUrl: string | null;
  imageUrl: string | null;
  featured: boolean;
  displayOrder: number | null;
  active: boolean;
}

export interface ExperiencePayload {
  title: string;
  organization: string | null;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  type: ExperienceType;
  displayOrder: number | null;
}

export interface AchievementPayload {
  title: string;
  organization: string | null;
  description: string | null;
  date: string | null;
  displayOrder: number | null;
}

// ---------------------------------------------------------------------------
// Public data sourcing (network / cache / bundled offline snapshot)
// ---------------------------------------------------------------------------

export type DataSource = 'network' | 'cache' | 'offline';

export interface Sourced<T> {
  data: T;
  source: DataSource;
  cachedAt?: number;
}

// ---------------------------------------------------------------------------
// Terminal
// ---------------------------------------------------------------------------

export type TerminalLineKind =
  | 'system'
  | 'command'
  | 'output'
  | 'muted'
  | 'success'
  | 'error'
  | 'warning'
  | 'heading'
  | 'accent';

export interface OutputLine {
  kind: TerminalLineKind;
  text: string;
}

export interface TerminalEntryLine {
  type: 'line';
  id: string;
  kind: TerminalLineKind;
  text: string;
}

export interface TerminalEntryBlock {
  type: 'block';
  id: string;
  lines: OutputLine[];
  animated: boolean;
}

export type TerminalEntry = TerminalEntryLine | TerminalEntryBlock;

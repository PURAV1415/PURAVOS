import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  FolderGit2,
  Inbox,
  Layers,
  Mail,
  Pencil,
  Plus,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { adminService } from '../services/adminService';
import type { DashboardStats } from '../types';
import { PanelError, PanelHeader, PanelLoading } from './ui';
import { useAdminErrorHandler } from './useAdminError';

export type AdminTab = 'overview' | 'projects' | 'skills' | 'experience' | 'achievements' | 'messages' | 'profile';

interface AdminOverviewProps {
  onNavigate: (tab: AdminTab) => void;
  /** Name of the signed-in administrator, for the greeting. */
  username: string;
}

interface StatCard {
  label: string;
  value: number | undefined;
  hint: string;
  icon: LucideIcon;
  accent: string;
  tab: AdminTab;
}

/** Dashboard landing tab: live counts from the backend plus quick navigation. */
export default function AdminOverview({ onNavigate, username }: AdminOverviewProps) {
  const handleError = useAdminErrorHandler();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await adminService.getStats());
    } catch (err) {
      setError(handleError(err, 'Dashboard statistics could not be loaded.').message);
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <PanelHeader title="Overview" description="A quick snapshot of everything published on PURAV.OS." />
        <PanelLoading label="Loading dashboard…" />
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="space-y-6">
        <PanelHeader title="Overview" description="A quick snapshot of everything published on PURAV.OS." />
        <PanelError message={error} onRetry={() => void load()} />
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  const cards: StatCard[] = [
    { label: 'Projects', value: stats.totalProjects, hint: `${stats.activeProjects} published · ${stats.totalProjects - stats.activeProjects} hidden`, icon: FolderGit2, accent: 'border-sky-400/30 bg-sky-400/10 text-sky-300', tab: 'projects' },
    { label: 'Skills', value: stats.totalSkills, hint: 'Grouped into 4 categories', icon: Layers, accent: 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300', tab: 'skills' },
    { label: 'Experience entries', value: stats.totalExperiences, hint: 'Leadership & training timeline', icon: Briefcase, accent: 'border-violet-400/30 bg-violet-400/10 text-violet-300', tab: 'experience' },
    { label: 'Achievements', value: stats.totalAchievements, hint: 'Hackathons & recognitions', icon: Award, accent: 'border-amber-400/30 bg-amber-400/10 text-amber-300', tab: 'achievements' },
    { label: 'Unread messages', value: stats.unreadMessages, hint: `${stats.totalMessages} total received`, icon: Mail, accent: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300', tab: 'messages' },
  ];

  const quickActions: Array<{ label: string; description: string; icon: LucideIcon; tab: AdminTab }> = [
    { label: 'Add a project', description: 'Showcase something new on the portfolio.', icon: Plus, tab: 'projects' },
    { label: 'Update your profile', description: 'Headline, about text, links and photo.', icon: UserRound, tab: 'profile' },
    { label: 'Check the inbox', description: 'Read and reply to visitor messages.', icon: Inbox, tab: 'messages' },
    { label: 'Edit skills', description: 'Add or hide technologies.', icon: Pencil, tab: 'skills' },
  ];

  return (
    <div className="space-y-6">
      <PanelHeader
        title={`Welcome back, ${username}.`}
        description="A quick snapshot of everything published on PURAV.OS. All changes you make here go live immediately."
        action={
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void load()} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh stats'}
          </button>
        }
      />

      {error && <PanelError message={error} onRetry={() => void load()} />}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <li key={card.label}>
              <button
                type="button"
                onClick={() => onNavigate(card.tab)}
                className="glass-card glass-card-hover flex w-full items-start gap-4 p-5 text-left"
              >
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${card.accent}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-mono text-[11px] uppercase tracking-wider text-dim">{card.label}</span>
                  <span className="mt-1 block text-3xl font-bold tracking-tight text-white">{card.value}</span>
                  <span className="mt-1 block text-xs text-fog">{card.hint}</span>
                </span>
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={() => onNavigate('messages')}
            className="glass-card glass-card-hover flex h-full w-full items-start gap-4 p-5 text-left"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-600/50 bg-slate-800/50 text-fog">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-dim">Inbox status</span>
              <span className="mt-1 block text-lg font-bold tracking-tight text-white">
                {stats.unreadMessages === 0 ? 'All caught up' : `${stats.unreadMessages} to review`}
              </span>
              <span className="mt-1 block text-xs text-fog">
                {stats.unreadMessages === 0 ? 'No unread messages right now.' : 'Open the inbox to read them.'}
              </span>
            </span>
          </button>
        </li>
      </ul>

      <section className="glass-card p-5 sm:p-6">
        <h3 className="text-sm font-semibold text-sky-200">Quick actions</h3>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <li key={action.label}>
                <button
                  type="button"
                  onClick={() => onNavigate(action.tab)}
                  className="flex w-full items-start gap-3 rounded-xl border border-slate-700/50 bg-slate-950/40 p-4 text-left transition hover:border-sky-400/50 hover:bg-sky-400/5"
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                  <span>
                    <span className="block text-sm font-semibold text-mist">{action.label}</span>
                    <span className="mt-0.5 block text-xs text-dim">{action.description}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

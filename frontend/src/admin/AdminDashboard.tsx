import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Briefcase,
  ExternalLink,
  FolderGit2,
  Inbox,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { cn } from '../utils/cn';
import BackgroundFx from '../components/layout/BackgroundFx';
import AdminOverview, { type AdminTab } from './AdminOverview';
import ProjectsPanel from './ProjectsPanel';
import SkillsPanel from './SkillsPanel';
import ExperiencePanel from './ExperiencePanel';
import AchievementsPanel from './AchievementsPanel';
import MessagesPanel from './MessagesPanel';
import ProfilePanel from './ProfilePanel';

const TABS: Array<{ id: AdminTab; label: string; icon: LucideIcon }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'skills', label: 'Skills', icon: Layers },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'messages', label: 'Messages', icon: Inbox },
  { id: 'profile', label: 'Profile', icon: UserRound },
];

/** Authenticated admin dashboard shell: top bar, section navigation and the active panel. */
export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
      toast.info('You have been signed out.');
      navigate('/admin/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="relative min-h-screen">
      <BackgroundFx />

      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#080B12]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/" className="font-mono text-sm font-bold tracking-[0.18em] text-mist" aria-label="PURAV.OS home">
              PURAV<span className="text-sky-400">.OS</span>
            </Link>
            <span className="hidden h-5 w-px bg-slate-700 sm:block" aria-hidden="true" />
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.2em] text-dim sm:inline">Control Panel</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-lg border border-slate-700/60 bg-slate-950/50 px-3 py-1.5 text-xs text-fog sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              <span className="font-mono">{user?.username ?? 'admin'}</span>
            </span>
            <Link to="/" className="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">View portfolio</span>
              <span className="sm:hidden">Site</span>
            </Link>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleLogout()} disabled={signingOut}>
              {signingOut ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:py-8">
        <nav aria-label="Admin sections" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <li key={item.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    onClick={() => setTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                      active
                        ? 'border border-sky-400/30 bg-sky-400/10 text-white'
                        : 'border border-transparent text-fog hover:bg-slate-800/50 hover:text-white',
                    )}
                  >
                    <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-sky-300' : 'text-dim')} aria-hidden="true" />
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <main id="admin-main" className="min-w-0" aria-label="Admin content">
          {tab === 'overview' && <AdminOverview onNavigate={setTab} username={user?.username ?? 'admin'} />}
          {tab === 'projects' && <ProjectsPanel />}
          {tab === 'skills' && <SkillsPanel />}
          {tab === 'experience' && <ExperiencePanel />}
          {tab === 'achievements' && <AchievementsPanel />}
          {tab === 'messages' && <MessagesPanel />}
          {tab === 'profile' && <ProfilePanel />}
        </main>
      </div>
    </div>
  );
}

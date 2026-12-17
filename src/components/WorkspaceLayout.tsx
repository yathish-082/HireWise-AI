import React, { useState } from 'react';
import {
  Bell,
  Briefcase,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import type { DbUser } from '../types/hirewise.ts';

export type WorkspaceTab =
  | 'dashboard'
  | 'jobs'
  | 'upload'
  | 'candidates'
  | 'pipeline'
  | 'profile'
  | 'admin';

interface WorkspaceLayoutProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  user: DbUser | null;
  isDemo: boolean;
  onExitDemoToAuth: () => void;
  onLogout: () => void;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  recentNotifications: Array<{ id: number; details: string; createdAt: string }>;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'jobs', label: 'Job Openings', icon: Briefcase },
  { id: 'upload', label: 'Resume Upload', icon: UploadCloud },
  { id: 'candidates', label: 'Candidates & Compare', icon: Users },
  { id: 'pipeline', label: 'Hiring Pipeline', icon: GitBranch },
  { id: 'profile', label: 'Recruiter Profile', icon: Settings },
  { id: 'admin', label: 'Admin Governance', icon: Shield },
];

export function WorkspaceLayout({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  user,
  isDemo,
  onExitDemoToAuth,
  onLogout,
  globalSearch,
  onGlobalSearchChange,
  recentNotifications,
  children,
}: WorkspaceLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const activeLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Dashboard';

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div>
        <div className="px-2 py-3 mb-4 border-b border-slate-200 dark:border-slate-800/80">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            HireWise AI
          </span>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            if (item.id === 'admin' && !isDemo && user?.role !== 'admin') {
              return null;
            }
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-3">
        <div className="flex items-center gap-3 px-2">
          <img
            src={
              user?.avatarUrl ||
              '/src/assets/images/avatar_recruiter_lead_1797498993340.jpg'
            }
            alt={user?.fullName || 'Recruiter'}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover border border-slate-300 dark:border-slate-700 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
              {isDemo ? 'Demo Recruiter' : user?.fullName || 'Recruiter'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {isDemo ? 'Demo Workspace' : user?.role || 'recruiter'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={isDemo ? onExitDemoToAuth : onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>{isDemo ? 'Sign In with Google' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070B16] dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#090E1C] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-white dark:bg-[#090E1C] h-full border-r border-slate-200 dark:border-slate-800 z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute top-3 right-3 p-1.5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-[#070B16]/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
              <span>Workspace</span>
              <span className="mx-2">/</span>
              <span className="text-slate-900 dark:text-white font-semibold">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0B1120] px-3 py-1.5">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => {
                  onGlobalSearchChange(e.target.value);
                  if (e.target.value && activeTab !== 'candidates') {
                    onSelectTab('candidates');
                  }
                }}
                placeholder="Quick candidate search..."
                className="bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none w-44"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                aria-label="Notifications"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-500"
              >
                <Bell className="w-4 h-4" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-xl z-40">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Recent Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2 space-y-2 max-h-60 overflow-y-auto">
                    {recentNotifications.length === 0 ? (
                      <p className="text-xs text-slate-500 py-3">No recent alerts.</p>
                    ) : (
                      recentNotifications.slice(0, 5).map((n) => (
                        <div key={n.id} className="text-xs pb-2 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                          <p className="text-slate-700 dark:text-slate-300">{n.details}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-500"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Clear Demo Mode Banner */}
        {isDemo && (
          <div className="bg-amber-500/10 border-b border-amber-500/25 px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-amber-800 dark:text-amber-200">
              <strong>Demo Mode Active:</strong> Exploring sample candidate and job data locally. Sign in with Google to use live Gemini PDF/DOCX parsing and PostgreSQL persistence.
            </span>
            <button
              type="button"
              onClick={onExitDemoToAuth}
              className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold whitespace-nowrap shrink-0"
            >
              Sign In with Google
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

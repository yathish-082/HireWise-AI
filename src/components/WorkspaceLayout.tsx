import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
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
  Sparkles,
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
  onFocusAiInsights: () => void;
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

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'candidates', label: 'Candidates', icon: Users },
  { id: 'upload', label: 'Resume Upload', icon: UploadCloud },
  { id: 'pipeline', label: 'Pipeline', icon: GitBranch },
];

export function WorkspaceLayout({
  activeTab,
  onSelectTab,
  onFocusAiInsights,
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
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeLabel =
    NAV_ITEMS.find((n) => n.id === activeTab)?.label ||
    (activeTab === 'profile' ? 'Settings' : activeTab === 'admin' ? 'Admin' : 'Dashboard');

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between px-4 py-5 bg-white dark:bg-[#0B1120]">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-2.5 px-2 mb-5">
          <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-[#1D7AFC] text-white flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <span className="font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            HireWise AI
          </span>
        </div>

        {/* Sidebar Quick Search matching screenshot */}
        <div className="mb-5">
          <div className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#070B16] px-3.5 py-2 focus-within:border-[#1D7AFC] transition-colors">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              ref={searchRef}
              type="text"
              value={globalSearch}
              onChange={(e) => {
                onGlobalSearchChange(e.target.value);
                if (e.target.value && activeTab !== 'candidates') {
                  onSelectTab('candidates');
                }
              }}
              placeholder="Search here..."
              className="w-full bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            <span className="text-[10px] font-mono text-slate-400 border border-slate-200 dark:border-slate-700 rounded-full px-1.5 py-0.5 leading-none shrink-0">
              /
            </span>
          </div>
        </div>

        {/* Primary Nav */}
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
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
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-[#1D7AFC] to-[#3B82F6] text-white shadow-sm shadow-blue-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              onFocusAiInsights();
              setMobileOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 shrink-0 text-[#1D7AFC]" />
            <span className="truncate">AI Insights</span>
          </button>
        </nav>
      </div>

      {/* Bottom Utility Section matching screenshot */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-1">
        <button
          type="button"
          onClick={() => {
            onSelectTab('profile');
            setMobileOpen(false);
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap ${
            activeTab === 'profile'
              ? 'bg-gradient-to-r from-[#1D7AFC] to-[#3B82F6] text-white shadow-sm shadow-blue-500/25'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>Settings</span>
        </button>

        {(isDemo || user?.role === 'admin') && (
          <button
            type="button"
            onClick={() => {
              onSelectTab('admin');
              setMobileOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap ${
              activeTab === 'admin'
                ? 'bg-gradient-to-r from-[#1D7AFC] to-[#3B82F6] text-white shadow-sm shadow-blue-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4 shrink-0" />
            <span>Admin Governance</span>
          </button>
        )}

        <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 px-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={
                user?.avatarUrl ||
                '/src/assets/images/avatar_recruiter_lead_1797498993340.jpg'
              }
              alt={user?.fullName || 'Recruiter'}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {isDemo ? 'Alex Mercer' : user?.fullName || 'Recruiter'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isDemo ? 'Demo Workspace' : user?.role || 'recruiter'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={isDemo ? onExitDemoToAuth : onLogout}
            title={isDemo ? 'Sign In with Google' : 'Sign Out'}
            aria-label={isDemo ? 'Sign In with Google' : 'Sign Out'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F6F8FC] text-slate-900 dark:bg-[#070B16] dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0B1120] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0B1120] h-full border-r border-slate-200 dark:border-slate-800 z-10 overflow-y-auto">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute top-3.5 right-3 p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Header (Desktop dashboard uses the integrated welcome row like the screenshot) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
              {activeLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                aria-label="Notifications"
                className="p-2 rounded-full border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              >
                <Bell className="w-4 h-4" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-xl z-40">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Recent Activity
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2 space-y-2 max-h-56 overflow-y-auto">
                    {recentNotifications.slice(0, 5).map((n) => (
                      <div key={n.id} className="text-xs pb-2 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                        <p className="text-slate-700 dark:text-slate-300">{n.details}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-full border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Non-dashboard pages get a clean compact breadcrumb header on desktop */}
        {activeTab !== 'dashboard' && (
          <div className="hidden lg:flex items-center justify-between px-8 pt-6 pb-2 max-w-[1440px] w-full mx-auto">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">HireWise AI Workspace</p>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {activeLabel}
              </h1>
            </div>
            <div className="flex items-center gap-2.5">
              {isDemo && (
                <button
                  type="button"
                  onClick={onExitDemoToAuth}
                  className="px-3.5 py-2 rounded-full border border-amber-300 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 transition-colors"
                >
                  Demo Mode · Sign In with Google
                </button>
              )}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle theme"
                className="p-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 hover:border-[#1D7AFC] transition-colors"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {/* Clear Demo Mode Strip when on Dashboard */}
        {isDemo && activeTab === 'dashboard' && (
          <div className="bg-blue-50/90 dark:bg-blue-950/30 border-b border-blue-200/70 dark:border-blue-900/50 px-4 sm:px-8 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-slate-700 dark:text-slate-300">
              <strong className="text-[#1D7AFC]">Demo Workspace:</strong> Exploring sample hiring data locally. Sign in with Google for live Gemini PDF/DOCX parsing and PostgreSQL persistence.
            </span>
            <button
              type="button"
              onClick={onExitDemoToAuth}
              className="px-3 py-1 rounded-full bg-[#1D7AFC] hover:bg-[#1565D8] text-white font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Sign In with Google
            </button>
          </div>
        )}

        <main className="flex-1 px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1440px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}

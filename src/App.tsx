import React, { Component, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, authFetch, logOut } from './lib/firebase.ts';
import {
  buildDemoDashboard,
  DEMO_ADMIN_OVERVIEW,
  DEMO_CANDIDATES,
  DEMO_JOBS,
} from './lib/demo-data.ts';
import type {
  AdminOverviewData,
  CandidateProfile,
  DashboardSnapshot,
  DbUser,
  JobOpening,
  PipelineStage,
  RecruiterProfile,
} from './types/hirewise.ts';
import { ToastProvider, useToast } from './components/ToastProvider.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { AuthView } from './components/AuthView.tsx';
import { WorkspaceLayout, type WorkspaceTab } from './components/WorkspaceLayout.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { JobsView } from './components/JobsView.tsx';
import { UploadScreenView } from './components/UploadScreenView.tsx';
import { CandidatesView } from './components/CandidatesView.tsx';
import { PipelineView } from './components/PipelineView.tsx';
import { AdminAndSettingsView } from './components/AdminAndSettingsView.tsx';

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8FC] text-slate-900 flex items-center justify-center p-6">
          <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-3 shadow-sm">
            <h1 className="font-display text-lg font-bold">Something went wrong</h1>
            <p className="text-xs text-slate-500">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#1D7AFC] text-white text-xs font-semibold"
            >
              Reload HireWise AI
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function HireWiseAppContent() {
  const { pushToast } = useToast();
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('hirewise-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [viewMode, setViewMode] = useState<'landing' | 'auth' | 'workspace'>('landing');
  const [isDemo, setIsDemo] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [openJobModalSignal, setOpenJobModalSignal] = useState(0);
  const [focusAiInsightsSignal, setFocusAiInsightsSignal] = useState(0);

  // Auth & Live State
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [profile, setProfile] = useState<RecruiterProfile | null>(null);

  // Live Data State
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardSnapshot | null>(null);
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [adminOverview, setAdminOverview] = useState<AdminOverviewData | null>(null);

  // Demo Data State
  const [demoJobs, setDemoJobs] = useState<JobOpening[]>(DEMO_JOBS);
  const [demoCandidates, setDemoCandidates] = useState<CandidateProfile[]>(DEMO_CANDIDATES);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('hirewise-theme', theme);
  }, [theme]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFbUser(u);
      setAuthReady(true);
      if (u) {
        setIsDemo(false);
        setViewMode('workspace');
      }
    });
    return unsub;
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!fbUser) return;
    setLoadingWorkspace(true);
    try {
      const [meRes, dashRes, jobsRes, candRes] = await Promise.all([
        authFetch('/api/auth/me'),
        authFetch('/api/dashboard'),
        authFetch('/api/jobs'),
        authFetch('/api/candidates'),
      ]);

      const [meData, dashData, jobsData, candData] = await Promise.all([
        meRes.json(),
        dashRes.json(),
        jobsRes.json(),
        candRes.json(),
      ]);

      if (!meRes.ok) throw new Error(meData.error || 'Failed to sync recruiter account');

      setDbUser(meData.user);
      setProfile(meData.profile);
      setDashboard(dashData);
      setJobs(jobsData.jobs || []);
      setCandidates(candData.candidates || []);

      if (meData.user?.role === 'admin') {
        const adminRes = await authFetch('/api/admin/overview');
        if (adminRes.ok) {
          setAdminOverview(await adminRes.json());
        }
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Workspace Sync Error',
        message: err instanceof Error ? err.message : 'Unable to load workspace data.',
      });
    } finally {
      setLoadingWorkspace(false);
    }
  }, [fbUser, pushToast]);

  useEffect(() => {
    if (authReady && fbUser && !isDemo) {
      loadWorkspaceData();
    }
  }, [authReady, fbUser, isDemo, loadWorkspaceData]);

  const handleEnterDemo = () => {
    setIsDemo(true);
    setViewMode('workspace');
    setActiveTab('dashboard');
  };

  const handleLogout = async () => {
    await logOut();
    setDbUser(null);
    setProfile(null);
    setDashboard(null);
    setJobs([]);
    setCandidates([]);
    setAdminOverview(null);
    setIsDemo(false);
    setViewMode('landing');
  };

  const handleCreateJobShortcut = () => {
    setActiveTab('jobs');
    setOpenJobModalSignal((s) => s + 1);
  };

  const handleOpenCandidateFromDashboard = (candidateName: string) => {
    setGlobalSearch(candidateName);
    setActiveTab('candidates');
  };

  const demoDashboard = buildDemoDashboard(demoJobs, demoCandidates);

  if (viewMode === 'landing') {
    return (
      <LandingPage
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onGetStarted={() => {
          if (fbUser) {
            setIsDemo(false);
            setViewMode('workspace');
          } else {
            setViewMode('auth');
          }
        }}
        onExploreDemo={handleEnterDemo}
      />
    );
  }

  if (viewMode === 'auth') {
    return (
      <AuthView
        onBack={() => setViewMode('landing')}
        onEnterDemo={handleEnterDemo}
        onAuthSuccess={() => {
          setIsDemo(false);
          setViewMode('workspace');
        }}
      />
    );
  }

  const activeJobs = isDemo ? demoJobs : jobs;
  const activeCandidates = isDemo ? demoCandidates : candidates;
  const activeDashboard = isDemo ? demoDashboard : dashboard;
  const activeAdmin = isDemo ? DEMO_ADMIN_OVERVIEW : adminOverview;

  return (
    <WorkspaceLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onFocusAiInsights={() => {
        setActiveTab('dashboard');
        setFocusAiInsightsSignal((s) => s + 1);
      }}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      user={dbUser}
      isDemo={isDemo}
      onExitDemoToAuth={() => setViewMode('auth')}
      onLogout={handleLogout}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      recentNotifications={activeDashboard?.recentActivities || []}
    >
      {activeTab === 'dashboard' && (
        <DashboardView
          snapshot={activeDashboard}
          candidates={activeCandidates}
          user={dbUser}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          loading={!isDemo && loadingWorkspace && !dashboard}
          isDemo={isDemo}
          focusAiSignal={focusAiInsightsSignal}
          onNavigate={(tab) => setActiveTab(tab)}
          onCreateNewJob={handleCreateJobShortcut}
          onInspectCandidate={handleOpenCandidateFromDashboard}
          onRefresh={loadWorkspaceData}
        />
      )}

      {activeTab === 'jobs' && (
        <JobsView
          jobs={activeJobs}
          isDemo={isDemo}
          openCreateSignal={openJobModalSignal}
          onRefresh={loadWorkspaceData}
          onDemoCreate={(job) => setDemoJobs((prev) => [job, ...prev])}
          onDemoUpdate={(updated) =>
            setDemoJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)))
          }
          onDemoDelete={(id) => setDemoJobs((prev) => prev.filter((j) => j.id !== id))}
        />
      )}

      {activeTab === 'upload' && (
        <UploadScreenView
          jobs={activeJobs}
          isDemo={isDemo}
          onRefresh={loadWorkspaceData}
          onDemoAddCandidate={(cand) => setDemoCandidates((prev) => [cand, ...prev])}
          onNavigateCandidates={() => setActiveTab('candidates')}
        />
      )}

      {activeTab === 'candidates' && (
        <CandidatesView
          candidates={activeCandidates}
          jobs={activeJobs}
          isDemo={isDemo}
          globalSearch={globalSearch}
          onRefresh={loadWorkspaceData}
          onDemoUpdateCandidate={(updated) =>
            setDemoCandidates((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
          }
          onDemoDeleteCandidate={(id) =>
            setDemoCandidates((prev) => prev.filter((c) => c.id !== id))
          }
        />
      )}

      {activeTab === 'pipeline' && (
        <PipelineView
          candidates={activeCandidates}
          jobs={activeJobs}
          isDemo={isDemo}
          onRefresh={loadWorkspaceData}
          onDemoMoveStage={(matchId: number, stage: PipelineStage) =>
            setDemoCandidates((prev) =>
              prev.map((c) => ({
                ...c,
                matches: c.matches.map((m) => (m.id === matchId ? { ...m, stage } : m)),
              })),
            )
          }
        />
      )}

      {(activeTab === 'profile' || activeTab === 'admin') && (
        <AdminAndSettingsView
          mode={activeTab}
          user={dbUser}
          profile={profile}
          adminOverview={activeAdmin}
          isDemo={isDemo}
          onRefreshProfile={loadWorkspaceData}
          onRefreshAdmin={loadWorkspaceData}
        />
      )}
    </WorkspaceLayout>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <ToastProvider>
        <HireWiseAppContent />
      </ToastProvider>
    </AppErrorBoundary>
  );
}

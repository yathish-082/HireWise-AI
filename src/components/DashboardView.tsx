import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Database,
  GitBranch,
  Moon,
  Plus,
  Sparkles,
  Sun,
  UploadCloud,
  Users,
  Video,
} from 'lucide-react';
import type { CandidateProfile, DashboardSnapshot, DbUser } from '../types/hirewise.ts';
import { authFetch } from '../lib/firebase.ts';
import { useToast } from './ToastProvider.tsx';

interface DashboardViewProps {
  snapshot: DashboardSnapshot | null;
  candidates: CandidateProfile[];
  user: DbUser | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  loading: boolean;
  isDemo: boolean;
  focusAiSignal: number;
  onNavigate: (tab: 'jobs' | 'upload' | 'candidates' | 'pipeline') => void;
  onCreateNewJob: () => void;
  onInspectCandidate: (candidateName: string) => void;
  onRefresh: () => Promise<void>;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60000) return 'Just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

const AVATAR_TONES = [
  'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
];

const SCHEDULE_BAR_COLORS = [
  'bg-emerald-500',
  'bg-amber-400',
  'bg-violet-500',
  'bg-[#1D7AFC]',
];

export function DashboardView({
  snapshot,
  candidates,
  user,
  theme,
  onToggleTheme,
  loading,
  isDemo,
  focusAiSignal,
  onNavigate,
  onCreateNewJob,
  onInspectCandidate,
  onRefresh,
}: DashboardViewProps) {
  const { pushToast } = useToast();
  const aiInputRef = useRef<HTMLInputElement | null>(null);
  const [question, setQuestion] = useState(
    'What caused the drop-off between screening and shortlisting?',
  );
  const [exploring, setExploring] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [selectedDayIdx, setSelectedDayIdx] = useState(2);
  const [aiInsight, setAiInsight] = useState<{
    answer: string;
    highlights: string[];
    recommendedCandidateNames: string[];
  } | null>(null);

  useEffect(() => {
    if (focusAiSignal > 0) {
      aiInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      aiInputRef.current?.focus();
    }
  }, [focusAiSignal]);

  // Dynamic 6-day calendar strip centered around today
  const weekDays = useMemo(() => {
    const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const base = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() - 2 + i);
      return {
        label: letters[d.getDay()],
        date: d.getDate(),
        isToday: i === 2,
      };
    });
  }, []);

  // Derive upcoming interview / review items from real candidates in active stages
  const upcomingReviews = useMemo(() => {
    const timeSlots = [
      '8:30am to 9:00am',
      '10:00am to 10:45am',
      '1:30pm to 2:15pm',
      '4:00pm to 4:30pm',
    ];
    const active = candidates
      .flatMap((c) =>
        c.matches
          .filter((m) => ['Interview', 'Shortlisted', 'Under Review', 'Screening'].includes(m.stage))
          .map((m) => ({
            id: m.id,
            candidateName: c.fullName,
            role: m.jobTitle,
            stage: m.stage,
            score: m.humanOverrideScore ?? m.overallScore,
          })),
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    return active.map((item, idx) => ({
      ...item,
      slot: timeSlots[(idx + selectedDayIdx) % timeSlots.length],
      barColor: SCHEDULE_BAR_COLORS[idx % SCHEDULE_BAR_COLORS.length],
    }));
  }, [candidates, selectedDayIdx]);

  // 5-stage progression funnel for the hero chart
  const progressFunnel = useMemo(() => {
    if (!snapshot) return [];
    const stageMap = new Map(snapshot.stageCounts.map((s) => [s.stage, s.count]));
    const totalApps = Math.max(snapshot.kpis.totalCandidates, snapshot.stageCounts.reduce((a, b) => a + b.count, 0));
    const screened = snapshot.kpis.resumesProcessed || totalApps;
    const shortlisted =
      (stageMap.get('Shortlisted') ?? 0) +
      (stageMap.get('Interview') ?? 0) +
      (stageMap.get('Selected') ?? 0);
    const interviews = (stageMap.get('Interview') ?? 0) + (stageMap.get('Selected') ?? 0);
    const selected = stageMap.get('Selected') ?? 0;

    const raw = [
      { stage: 'Applications', count: totalApps },
      { stage: 'Screened', count: screened },
      { stage: 'Shortlisted', count: shortlisted },
      { stage: 'Interviews', count: interviews },
      { stage: 'Selected', count: selected },
    ];

    return raw.map((item, idx) => {
      const prev = idx === 0 ? item.count : raw[idx - 1].count;
      const conversion = prev > 0 ? Math.round((item.count / prev) * 100) : 100;
      const dropOff = idx === 0 ? 0 : Math.max(0, 100 - conversion);
      return {
        ...item,
        conversion,
        dropOff,
      };
    });
  }, [snapshot]);

  const handleExplore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !snapshot) return;
    setExploring(true);

    try {
      if (isDemo) {
        const top = snapshot.topMatches[0];
        setAiInsight({
          answer: top
            ? `Across ${snapshot.kpis.totalCandidates} candidates and ${snapshot.kpis.activeJobs} active openings, ${top.candidateName} leads with a ${top.overallScore}% match for ${top.jobTitle}. ${snapshot.kpis.awaitingReview} candidate(s) currently await human review before interview scheduling.`
            : 'No candidates available in this workspace yet.',
          highlights: [
            `Average Match Score: ${snapshot.kpis.avgMatchScore}%`,
            `Shortlisted / Interviewing: ${snapshot.kpis.shortlistedCount}`,
            `Top Skill Supply: ${snapshot.topSkills.slice(0, 3).map((s) => s.skill).join(', ') || 'N/A'}`,
          ],
          recommendedCandidateNames: snapshot.topMatches.slice(0, 2).map((m) => m.candidateName),
        });
      } else {
        const res = await authFetch('/api/ai/explore', {
          method: 'POST',
          body: JSON.stringify({ question }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to run analytics query');
        setAiInsight(data.insight);
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'AI Analytics Query Failed',
        message: err instanceof Error ? err.message : 'Unable to analyze pipeline.',
      });
    } finally {
      setExploring(false);
    }
  };

  const handleSeedSample = async () => {
    if (isDemo) return;
    setSeeding(true);
    try {
      const res = await authFetch('/api/workspace/seed-sample', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load sample data');
      pushToast({
        type: 'success',
        title: 'Sample Workspace Loaded',
        message: `Added ${data.jobsCreated} sample job openings and ${data.candidatesCreated} sample candidates to PostgreSQL.`,
      });
      await onRefresh();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Failed to Load Sample Data',
        message: err instanceof Error ? err.message : 'Unexpected error',
      });
    } finally {
      setSeeding(false);
    }
  };

  if (loading || !snapshot) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-14 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-5">
            <div className="h-64 sm:h-72 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
            <div className="h-72 sm:h-80 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
          </div>
          <div className="lg:col-span-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
              <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
              <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
            </div>
            <div className="h-72 sm:h-80 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
          </div>
        </div>
      </div>
    );
  }

  const firstName = isDemo
    ? 'Alex'
    : (user?.fullName || 'Recruiter').split(' ')[0];
  const isEmpty = snapshot.kpis.totalCandidates === 0 && snapshot.kpis.totalJobs === 0;
  const topThree = snapshot.topMatches.slice(0, 3);
  const conversionRate =
    snapshot.kpis.resumesProcessed > 0
      ? Math.round((snapshot.kpis.shortlistedCount / snapshot.kpis.resumesProcessed) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Top Welcome Header Row matching reference screenshot */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Ask anything, review AI candidate matches, or uncover recruitment insights together.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('candidates')}
            title="View Candidates"
            aria-label="View Candidates"
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 hover:border-[#1D7AFC] hover:text-[#1D7AFC] flex items-center justify-center transition-colors"
          >
            <Users className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            title="Upload Resumes"
            aria-label="Upload Resumes"
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 hover:border-[#1D7AFC] hover:text-[#1D7AFC] flex items-center justify-center transition-colors"
          >
            <UploadCloud className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            title="Toggle Theme"
            aria-label="Toggle Theme"
            className="hidden lg:flex w-9 h-9 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 hover:border-[#1D7AFC] hover:text-[#1D7AFC] items-center justify-center transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onCreateNewJob}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-full bg-gradient-to-r from-[#1D7AFC] to-[#3B82F6] hover:from-[#1565D8] hover:to-[#2563EB] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-blue-500/25 transition-all whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create new job</span>
          </button>
        </div>
      </div>

      {/* Empty Workspace Onboarding Banner */}
      {isEmpty && !isDemo && (
        <div className="rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-white dark:bg-[#0B1120] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Your PostgreSQL Recruitment Workspace is Ready
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Create your first job opening and upload PDF/DOCX resumes, or load a clearly labeled sample dataset to explore right away.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onCreateNewJob}
              className="px-4 py-2 rounded-full bg-[#1D7AFC] hover:bg-[#1565D8] text-white text-xs font-semibold transition-colors"
            >
              Create First Job
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedSample}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-[#1D7AFC] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
            >
              <Database className="w-3.5 h-3.5 text-[#1D7AFC]" />
              <span>{seeding ? 'Loading Sample...' : 'Load Sample Workspace'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main 2-Column Asymmetric Bento Grid matching screenshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Top 3 Candidates + Upcoming Interviews */}
        <div className="lg:col-span-4 space-y-5">
          {/* Card 1: Top 3 Candidates AI Insights */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D7AFC]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Insights</span>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('candidates')}
                className="text-xs font-medium text-slate-400 hover:text-[#1D7AFC] transition-colors"
              >
                View all
              </button>
            </div>

            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-snug mt-3">
              Top 3 candidates likely to convert this week
            </h2>

            {topThree.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Screen candidates against an active job to surface top matches.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="mt-3 px-4 py-1.5 rounded-full bg-[#1D7AFC] text-white text-xs font-semibold"
                >
                  Upload Resumes
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {topThree.map((m, idx) => {
                  const score = m.humanOverrideScore ?? m.overallScore;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onInspectCandidate(m.candidateName)}
                      className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80 hover:border-blue-200 dark:hover:border-blue-800 hover:bg-[#F8FAFF] dark:hover:bg-slate-800/40 text-left transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            AVATAR_TONES[idx % AVATAR_TONES.length]
                          }`}
                        >
                          {getInitials(m.candidateName)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {m.candidateName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {m.jobTitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-display text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                          {score}%
                        </span>
                        <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-center tabular-nums">
                          {idx + 1}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 2: Upcoming Interviews & Reviews */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Upcoming Interviews
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pipeline')}
                className="text-xs font-medium text-slate-400 hover:text-[#1D7AFC] transition-colors"
              >
                Pipeline
              </button>
            </div>

            {/* Interactive 6-day Calendar Strip */}
            <div className="mt-4 grid grid-cols-6 gap-1.5 text-center">
              {weekDays.map((d, idx) => {
                const active = selectedDayIdx === idx;
                return (
                  <button
                    key={`${d.label}-${d.date}`}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className={`py-2 rounded-xl transition-colors ${
                      active
                        ? 'bg-[#EEF2FF] dark:bg-blue-500/20 text-[#4F46E5] dark:text-blue-300 font-bold'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <p className="text-[11px] font-medium">{d.label}</p>
                    <p className="text-xs font-semibold mt-0.5 tabular-nums">{d.date}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 space-y-2.5">
              {upcomingReviews.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                  Shortlist or move candidates to Interview in the pipeline to view review slots.
                </p>
              ) : (
                upcomingReviews.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onInspectCandidate(item.candidateName)}
                    className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80 hover:border-blue-200 dark:hover:border-blue-800 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-[3px] h-8 rounded-full shrink-0 ${item.barColor}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          Meet with {item.candidateName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                          {item.slot} · {item.stage}
                        </p>
                      </div>
                    </div>
                    <Video className="w-4 h-4 text-[#1D7AFC] shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: 3 KPI Cards + Recruitment Progress Chart + Bottom Status & Activity */}
        <div className="lg:col-span-8 space-y-5">
          {/* Top 3 KPI Cards matching screenshot */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="text-left rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active jobs</p>
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <span className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {snapshot.kpis.activeJobs}
                </span>
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {snapshot.kpis.totalJobs} total roles
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('candidates')}
              className="text-left rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Candidates in pipeline
              </p>
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <span className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {snapshot.kpis.totalCandidates}
                </span>
                <span className="text-xs font-medium text-amber-600 dark:text-amber-400 tabular-nums">
                  {snapshot.kpis.awaitingReview} awaiting review
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('pipeline')}
              className="text-left rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Shortlisted & interviewed
              </p>
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <span className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {snapshot.kpis.shortlistedCount}
                </span>
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {snapshot.kpis.avgMatchScore}% avg match
                </span>
              </div>
            </button>
          </div>

          {/* Recruitment Progress Hero Chart + Embedded AI Query Bar */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Recruitment Progress
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pipeline')}
                className="text-xs font-medium text-[#1D7AFC] hover:underline inline-flex items-center gap-1"
              >
                <span>Manage Pipeline</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 5 Stage Metric Header Columns aligned above chart (responsive on small screens) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
              {progressFunnel.map((item) => (
                <div key={item.stage} className="min-w-0">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.stage}
                  </p>
                  <p className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    {item.count}
                  </p>
                </div>
              ))}
            </div>

            {/* Smooth Blue Gradient Progress Area Chart */}
            <div className="h-52 w-full mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={progressFunnel} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="progressBlueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1D7AFC" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#60A5FA" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.22)'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="stage"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value, _name, props) => {
                      const payload = props?.payload as { conversion?: number; dropOff?: number };
                      return [
                        `${value ?? 0} candidates (Conversion: ${payload?.conversion ?? 100}% | Drop-off: -${payload?.dropOff ?? 0}%)`,
                        'Stage Volume',
                      ];
                    }}
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#0B1120' : '#ffffff',
                      borderColor: theme === 'dark' ? '#1e293b' : '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: theme === 'dark' ? '#f8fafc' : '#0f172a',
                      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#1D7AFC"
                    strokeWidth={2.5}
                    fill="url(#progressBlueGrad)"
                    activeDot={{ r: 5, fill: '#1D7AFC', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Embedded AI Insights Prompt Bar matching screenshot */}
            <form
              onSubmit={handleExplore}
              className="mt-4 rounded-xl border border-blue-200/80 dark:border-blue-900/50 bg-[#F8FAFF] dark:bg-[#070B16] p-3 flex flex-col sm:flex-row sm:items-center gap-3"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#1D7AFC]" />
                  <span>What would you like to explore next?</span>
                </div>
                <input
                  ref={aiInputRef}
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask AI Insights about bottlenecks, top skills, or candidate readiness..."
                  className="w-full bg-transparent text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={exploring || !question.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D7AFC] hover:bg-[#1565D8] disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 shadow-sm shadow-blue-500/20"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{exploring ? 'Analyzing...' : 'Analyze drop-off'}</span>
              </button>
            </form>

            {aiInsight && (
              <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4 space-y-2">
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {aiInsight.answer}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {aiInsight.highlights.map((h) => (
                    <span key={h}>· {h}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Split Row: Recruitment Status + Recent Activity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Recruitment Status */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Recruitment Status
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('candidates')}
                    className="text-xs font-medium text-slate-400 hover:text-[#1D7AFC]"
                  >
                    Details
                  </button>
                </div>

                <div className="mt-4 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Screened</p>
                    <p className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                      {snapshot.kpis.resumesProcessed}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Shortlisted</p>
                    <p className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                      {snapshot.kpis.shortlistedCount}
                    </p>
                  </div>
                </div>

                {/* Proportional Multi-Segment Bar */}
                <div className="mt-3 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex gap-0.5">
                  <div
                    className="bg-[#1D7AFC] h-full rounded-l-full"
                    style={{ width: `${Math.max(18, Math.min(75, conversionRate || 50))}%` }}
                  />
                  <div className="bg-amber-300 dark:bg-amber-500/80 h-full flex-1" />
                  <div className="bg-emerald-400 dark:bg-emerald-500/80 h-full w-10 rounded-r-full" />
                </div>
              </div>

              <div className="rounded-xl bg-[#F0F6FF] dark:bg-blue-950/30 p-3 flex items-center gap-2.5">
                <span className="w-[3px] h-7 rounded-full bg-[#1D7AFC] shrink-0" />
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-snug tabular-nums">
                  Recruitment shortlist conversion is currently{' '}
                  <strong className="text-slate-900 dark:text-white">{conversionRate}%</strong> across{' '}
                  {snapshot.kpis.resumesProcessed} parsed resumes.
                </p>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Recent activity
                  </h3>
                </div>
                <span className="text-xs text-slate-400 tabular-nums">
                  {snapshot.recentActivities.length} events
                </span>
              </div>

              {snapshot.recentActivities.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                  Activity events will appear here as you create jobs and screen resumes.
                </p>
              ) : (
                <div className="space-y-3">
                  {snapshot.recentActivities.slice(0, 3).map((act, idx) => (
                    <div
                      key={act.id}
                      className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-[#FAFBFD] dark:bg-[#070B16]/60 p-3"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span
                          className={`font-semibold ${
                            idx % 2 === 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-[#1D7AFC]'
                          }`}
                        >
                          {act.action.replace(/_/g, ' ')}
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          {formatRelativeTime(act.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200 mt-1.5 leading-snug line-clamp-2">
                        {act.details}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

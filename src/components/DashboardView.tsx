import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  FileSearch,
  Sparkles,
  Users,
  ArrowUpRight,
  Database,
} from 'lucide-react';
import type { DashboardSnapshot } from '../types/hirewise.ts';
import { authFetch } from '../lib/firebase.ts';
import { useToast } from './ToastProvider.tsx';

interface DashboardViewProps {
  snapshot: DashboardSnapshot | null;
  loading: boolean;
  isDemo: boolean;
  onNavigate: (tab: 'jobs' | 'upload' | 'candidates' | 'pipeline') => void;
  onRefresh: () => Promise<void>;
}

const CHART_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#64748b'];

export function DashboardView({
  snapshot,
  loading,
  isDemo,
  onNavigate,
  onRefresh,
}: DashboardViewProps) {
  const { pushToast } = useToast();
  const [question, setQuestion] = useState('');
  const [exploring, setExploring] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [aiInsight, setAiInsight] = useState<{
    answer: string;
    highlights: string[];
    recommendedCandidateNames: string[];
  } | null>(null);

  const handleExplore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !snapshot) return;
    setExploring(true);

    try {
      if (isDemo) {
        const top = snapshot.topMatches[0];
        setAiInsight({
          answer: top
            ? `Across ${snapshot.kpis.totalCandidates} demo candidates and ${snapshot.kpis.activeJobs} active openings, ${top.candidateName} leads with a ${top.overallScore}% match for ${top.jobTitle}. ${snapshot.kpis.awaitingReview} candidates currently await human review.`
            : 'No candidates available in this view yet.',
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
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
        </div>
      </div>
    );
  }

  const isEmpty = snapshot.kpis.totalCandidates === 0 && snapshot.kpis.totalJobs === 0;

  return (
    <div className="space-y-6">
      {/* Empty Workspace Onboarding Banner */}
      {isEmpty && !isDemo && (
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Your PostgreSQL Recruitment Workspace is Ready
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Create your first job opening and upload PDF/DOCX resumes, or optionally load a clearly labeled sample dataset to explore the workflow immediately.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
            >
              Create First Job
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedSample}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-cyan-400 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
            >
              <Database className="w-3.5 h-3.5 text-cyan-500" />
              <span>{seeding ? 'Loading Sample...' : 'Load Sample Workspace'}</span>
            </button>
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Candidates',
            value: snapshot.kpis.totalCandidates,
            sub: `${snapshot.kpis.resumesProcessed} resumes parsed`,
            icon: Users,
            accent: 'text-indigo-500',
          },
          {
            label: 'Active Job Openings',
            value: snapshot.kpis.activeJobs,
            sub: `${snapshot.kpis.totalJobs} total roles`,
            icon: Briefcase,
            accent: 'text-cyan-500',
          },
          {
            label: 'Awaiting Human Review',
            value: snapshot.kpis.awaitingReview,
            sub: 'New, parsing & screening',
            icon: Clock,
            accent: 'text-amber-500',
          },
          {
            label: 'Shortlisted & Selected',
            value: snapshot.kpis.shortlistedCount,
            sub: `Avg match score ${snapshot.kpis.avgMatchScore}%`,
            icon: CheckCircle2,
            accent: 'text-emerald-500',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
                <p className="font-display text-3xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
                  {kpi.value}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                  {kpi.sub}
                </p>
              </div>
              <div className={`p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 ${kpi.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Analytics Explorer Bar (Inspired by Reference Image 7) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
        <form onSubmit={handleExplore} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B16] px-3.5 py-2.5">
            <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask AI Insights: e.g. 'Who are our strongest full-stack matches and where are skill gaps?'"
              className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={exploring || !question.trim()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {exploring ? 'Analyzing...' : 'Analyze Pipeline'}
          </button>
        </form>

        {aiInsight && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {aiInsight.answer}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              {aiInsight.highlights.map((h) => (
                <span key={h}>• {h}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pipeline Funnel Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Recruitment Pipeline Distribution
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Candidate counts across all 8 human-reviewed stages
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pipeline')}
              className="text-xs font-medium text-indigo-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
            >
              <span>Manage Pipeline</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={snapshot.stageCounts} margin={{ top: 8, right: 8, left: -18, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
                <XAxis
                  dataKey="stage"
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={48}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    borderColor: '#1e293b',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {snapshot.stageCounts.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Score Distribution & Skill Supply */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Match Score Distribution
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                AI relevance bands across evaluated applications
              </p>
            </div>
            <FileSearch className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={snapshot.scoreBuckets} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
                <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    borderColor: '#1e293b',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fill="url(#scoreGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Top Matching Candidates + Recent Jobs & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Matching Candidates */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Top Matching Candidates
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('candidates')}
              className="text-xs font-medium text-indigo-600 dark:text-cyan-400 hover:underline"
            >
              View All & Compare
            </button>
          </div>

          {snapshot.topMatches.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No screened candidate matches yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="mt-3 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                Upload Resumes
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {snapshot.topMatches.map((m) => {
                const score = m.humanOverrideScore ?? m.overallScore;
                return (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-slate-900 dark:text-white truncate">
                        {m.candidateName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {m.jobTitle} · {m.stage} · {m.candidateYears} yrs exp
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-semibold text-indigo-600 dark:text-cyan-400 tabular-nums">
                        {score}%
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {m.recommendation}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Activity Log */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Recent Screening Activity
            </h3>
            <span className="text-xs text-slate-400 tabular-nums">
              {snapshot.recentActivities.length} events
            </span>
          </div>

          {snapshot.recentActivities.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              Activity events will appear here as you create jobs and screen resumes.
            </p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {snapshot.recentActivities.map((act) => (
                <div key={act.id} className="pb-3 border-b border-slate-100 dark:border-slate-800/70 last:border-0">
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-snug">
                    {act.details}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    {act.action} · {new Date(act.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

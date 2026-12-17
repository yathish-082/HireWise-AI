import React, { useMemo, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Download,
  Eye,
  FileText,
  GitCompare,
  Search,
  Sparkles,
  Trash2,
  X,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import type { CandidateMatch, CandidateProfile, JobOpening } from '../types/hirewise.ts';
import { FlipCard } from './FlipCard.tsx';
import { exportScreeningReportPdf } from '../lib/pdf-export.ts';
import { authFetch } from '../lib/firebase.ts';
import { useToast } from './ToastProvider.tsx';

interface CandidatesViewProps {
  candidates: CandidateProfile[];
  jobs: JobOpening[];
  isDemo: boolean;
  globalSearch: string;
  onRefresh: () => Promise<void>;
  onDemoUpdateCandidate: (updated: CandidateProfile) => void;
  onDemoDeleteCandidate: (id: number) => void;
}

const COMPARE_COLORS = ['#6366f1', '#06b6d4', '#a855f7', '#10b981'];

export function CandidatesView({
  candidates,
  jobs,
  isDemo,
  globalSearch,
  onRefresh,
  onDemoUpdateCandidate,
  onDemoDeleteCandidate,
}: CandidatesViewProps) {
  const { pushToast } = useToast();
  const [search, setSearch] = useState('');
  const [jobFilter, setJobFilter] = useState<string>('all');
  const [minScore, setMinScore] = useState<number>(0);
  const [minExp, setMinExp] = useState<number>(0);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const [selectedCandidate, setSelectedCandidate] = useState<CandidateProfile | null>(null);
  const [selectedMatchIdx, setSelectedMatchIdx] = useState(0);
  const [detailTab, setDetailTab] = useState<'report' | 'profile' | 'resume'>('report');

  // Override & Re-screen state
  const [overrideScore, setOverrideScore] = useState<string>('');
  const [overrideNote, setOverrideNote] = useState<string>('');
  const [savingOverride, setSavingOverride] = useState(false);
  const [rescreenJobId, setRescreenJobId] = useState<string>(jobs[0]?.id ? String(jobs[0].id) : '');
  const [rescreening, setRescreening] = useState(false);

  const query = (search || globalSearch).trim().toLowerCase();

  const filteredCandidates = useMemo(() => {
    return candidates
      .filter((c) => {
        if (c.yearsExperience < minExp) return false;
        const activeMatch =
          jobFilter === 'all'
            ? c.matches[0]
            : c.matches.find((m) => String(m.jobId) === jobFilter);
        if (jobFilter !== 'all' && !activeMatch) return false;
        const score = activeMatch
          ? activeMatch.humanOverrideScore ?? activeMatch.overallScore
          : 0;
        if (score < minScore) return false;

        if (!query) return true;
        const haystack = [
          c.fullName,
          c.currentTitle,
          c.highestEducation,
          c.summary,
          ...c.skills.map((s) => s.skillName),
          ...c.matches.map((m) => m.jobTitle),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      })
      .sort((a, b) => b.topScore - a.topScore);
  }, [candidates, jobFilter, minScore, minExp, query]);

  const toggleCompare = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        pushToast({
          type: 'info',
          title: 'Comparison Limit',
          message: 'You can compare up to 4 candidates side by side.',
        });
        return prev;
      }
      return [...prev, id];
    });
  };

  const comparedCandidates = candidates.filter((c) => compareIds.includes(c.id));

  const comparisonRadarData = useMemo(() => {
    const metrics = [
      { key: 'requiredSkillScore', label: 'Required Skills' },
      { key: 'preferredSkillScore', label: 'Preferred Skills' },
      { key: 'experienceScore', label: 'Experience' },
      { key: 'educationScore', label: 'Education' },
      { key: 'projectScore', label: 'Projects' },
    ] as const;

    return metrics.map((m) => {
      const row: Record<string, string | number> = { criterion: m.label };
      comparedCandidates.forEach((cand) => {
        const match = cand.matches[0];
        row[cand.fullName] = match ? match[m.key] : 0;
      });
      return row;
    });
  }, [comparedCandidates]);

  const activeDetailMatch: CandidateMatch | null = selectedCandidate
    ? selectedCandidate.matches[selectedMatchIdx] ?? selectedCandidate.matches[0] ?? null
    : null;

  const openDetail = (c: CandidateProfile) => {
    setSelectedCandidate(c);
    setSelectedMatchIdx(0);
    setDetailTab('report');
    const firstMatch = c.matches[0];
    setOverrideScore(firstMatch ? String(firstMatch.humanOverrideScore ?? firstMatch.overallScore) : '');
    setOverrideNote(firstMatch?.humanOverrideNote ?? '');
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate || !activeDetailMatch) return;
    const num = Number(overrideScore);
    if (Number.isNaN(num) || num < 0 || num > 100 || !overrideNote.trim()) {
      pushToast({
        type: 'error',
        title: 'Invalid Override',
        message: 'Enter a score between 0–100 and a brief human rationale note.',
      });
      return;
    }

    setSavingOverride(true);
    try {
      if (isDemo) {
        const updatedMatches = selectedCandidate.matches.map((m) =>
          m.id === activeDetailMatch.id
            ? { ...m, humanOverrideScore: num, humanOverrideNote: overrideNote.trim() }
            : m,
        );
        const updatedCand = {
          ...selectedCandidate,
          matches: updatedMatches,
          topScore: updatedMatches[0]?.humanOverrideScore ?? updatedMatches[0]?.overallScore ?? 0,
        };
        onDemoUpdateCandidate(updatedCand);
        setSelectedCandidate(updatedCand);
        pushToast({ type: 'success', title: 'Demo Score Override Saved' });
      } else {
        const res = await authFetch(`/api/matches/${activeDetailMatch.id}/override`, {
          method: 'PATCH',
          body: JSON.stringify({ score: num, note: overrideNote.trim() }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Override failed');
        pushToast({ type: 'success', title: 'Human Score Override Saved' });
        await onRefresh();
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Override Failed',
        message: err instanceof Error ? err.message : 'Unable to save override.',
      });
    } finally {
      setSavingOverride(false);
    }
  };

  const handleRescreen = async () => {
    if (!selectedCandidate || !rescreenJobId) return;
    if (isDemo) {
      pushToast({
        type: 'info',
        title: 'Sign In for Live AI Screening',
        message: 'Live Gemini screening against custom jobs requires signing in with Google.',
      });
      return;
    }
    setRescreening(true);
    try {
      const res = await authFetch('/api/candidates/screen', {
        method: 'POST',
        body: JSON.stringify({
          candidateId: selectedCandidate.id,
          jobId: Number(rescreenJobId),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Re-screening failed');
      pushToast({
        type: 'success',
        title: 'AI Screening Complete',
        message: `Scored ${data.match.overallScore}% against selected role.`,
      });
      await onRefresh();
      setSelectedCandidate(null);
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Screening Error',
        message: err instanceof Error ? err.message : 'Failed to screen candidate.',
      });
    } finally {
      setRescreening(false);
    }
  };

  const handleDeleteCandidate = async (candidate: CandidateProfile) => {
    try {
      if (isDemo) {
        onDemoDeleteCandidate(candidate.id);
        setSelectedCandidate(null);
        pushToast({ type: 'info', title: `Removed ${candidate.fullName} from demo view` });
        return;
      }
      const res = await authFetch(`/api/candidates/${candidate.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete candidate');
      setSelectedCandidate(null);
      pushToast({
        type: 'info',
        title: 'Candidate Data Deleted',
        message: `Removed ${candidate.fullName} and resume text per privacy policy.`,
      });
      await onRefresh();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Deletion Failed',
        message: err instanceof Error ? err.message : 'Could not delete record.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter & Compare Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:flex xl:flex-wrap items-center gap-3 flex-1">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B16] px-3 py-2 sm:col-span-2 xl:flex-1 xl:min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name, skill, degree, or role..."
              className="w-full bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none"
            />
          </div>

          <select
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            className="w-full xl:w-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B16] px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Job Openings</option>
            {jobs.map((j) => (
              <option key={j.id} value={String(j.id)}>
                {j.title}
              </option>
            ))}
          </select>

          <div className="flex items-center justify-between sm:justify-start gap-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1D7AFC]" />
              <label className="tabular-nums whitespace-nowrap">Min Score: {minScore}%</label>
            </div>
            <input
              type="range"
              min={0}
              max={95}
              step={5}
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="w-24 sm:w-20 accent-[#1D7AFC]"
            />
          </div>

          <select
            value={minExp}
            onChange={(e) => setMinExp(Number(e.target.value))}
            className="w-full xl:w-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B16] px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value={0}>Any Experience</option>
            <option value={2}>2+ Years</option>
            <option value={4}>4+ Years</option>
            <option value={6}>6+ Years</option>
          </select>
        </div>

        <button
          type="button"
          disabled={compareIds.length < 2}
          onClick={() => setShowCompareModal(true)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-full bg-[#1D7AFC] hover:bg-[#1565D8] disabled:opacity-45 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <GitCompare className="w-4 h-4" />
          <span>Compare ({compareIds.length}/4)</span>
        </button>
      </div>

      {/* Candidate Grid */}
      {filteredCandidates.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No candidates match your current filters
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Upload PDF or DOCX resumes or relax your score/experience thresholds.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCandidates.map((cand) => {
            const primaryMatch =
              jobFilter !== 'all'
                ? cand.matches.find((m) => String(m.jobId) === jobFilter)
                : cand.matches[0];
            const score = primaryMatch
              ? primaryMatch.humanOverrideScore ?? primaryMatch.overallScore
              : 0;
            const isSelectedForCompare = compareIds.includes(cand.id);

            return (
              <div
                key={cand.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 flex flex-col justify-between gap-4 hover:border-indigo-500/40 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                        {cand.fullName}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {cand.currentTitle || 'Candidate'} · {cand.yearsExperience} yrs exp
                      </p>
                    </div>
                    {primaryMatch && (
                      <div className="text-right shrink-0">
                        <span className="font-mono text-xl font-bold text-indigo-600 dark:text-cyan-400 tabular-nums">
                          {score}%
                        </span>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {primaryMatch.recommendation}
                        </p>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 line-clamp-2 leading-relaxed">
                    {cand.summary || 'No summary extracted from resume.'}
                  </p>

                  {/* Clean unboxed skill list */}
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Skills: </span>
                    {cand.skills.slice(0, 6).map((s) => s.skillName).join(' · ') || 'None extracted'}
                  </p>

                  {primaryMatch && (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      Role: <span className="text-slate-800 dark:text-slate-200">{primaryMatch.jobTitle}</span> ·{' '}
                      <span className="text-indigo-600 dark:text-cyan-400 font-medium">{primaryMatch.stage}</span>
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCompare(cand.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      isSelectedForCompare
                        ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-cyan-400'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isSelectedForCompare && <Check className="w-3.5 h-3.5" />}
                    <span>{isSelectedForCompare ? 'In Compare' : 'Compare'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openDetail(cand)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1D7AFC] hover:bg-[#1565D8] text-white text-xs font-semibold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Screening Report</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Side-by-Side Comparison Modal (2-4 candidates) */}
      {showCompareModal && comparedCandidates.length >= 2 && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-5xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 sm:p-6 shadow-2xl space-y-5 sm:space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Candidate Qualification Comparison
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Comparing {comparedCandidates.length} candidates strictly on job-related criteria
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Radar Comparison Chart (Inspired by Reference Image 2) */}
            <div className="h-80 w-full rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={comparisonRadarData}>
                  <PolarGrid stroke="rgba(148,163,184,0.22)" />
                  <PolarAngleAxis dataKey="criterion" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                  {comparedCandidates.map((cand, idx) => (
                    <Radar
                      key={cand.id}
                      name={cand.fullName}
                      dataKey={cand.fullName}
                      stroke={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                      fill={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                      fillOpacity={0.18}
                    />
                  ))}
                  <Legend />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B1120',
                      borderColor: '#1e293b',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Structured Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">Criterion</th>
                    {comparedCandidates.map((c) => (
                      <th key={c.id} className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                        {c.fullName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Overall Match</td>
                    {comparedCandidates.map((c) => {
                      const m = c.matches[0];
                      return (
                        <td key={c.id} className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-cyan-400 tabular-nums">
                          {m ? `${m.humanOverrideScore ?? m.overallScore}%` : 'Unscreened'}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Experience</td>
                    {comparedCandidates.map((c) => (
                      <td key={c.id} className="py-3 px-3 tabular-nums text-slate-800 dark:text-slate-200">
                        {c.yearsExperience} years
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Education</td>
                    {comparedCandidates.map((c) => (
                      <td key={c.id} className="py-3 px-3 text-slate-700 dark:text-slate-300">
                        {c.highestEducation || 'Not specified'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Matched Skills</td>
                    {comparedCandidates.map((c) => (
                      <td key={c.id} className="py-3 px-3 text-slate-700 dark:text-slate-300">
                        {(c.matches[0]?.screeningResult?.matchedRequiredSkills || []).join(', ') ||
                          c.skills.slice(0, 4).map((s) => s.skillName).join(', ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Missing Required</td>
                    {comparedCandidates.map((c) => (
                      <td key={c.id} className="py-3 px-3 text-amber-600 dark:text-amber-400">
                        {(c.matches[0]?.screeningResult?.missingRequiredSkills || []).join(', ') || 'None'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-500">Pipeline Stage</td>
                    {comparedCandidates.map((c) => (
                      <td key={c.id} className="py-3 px-3 text-slate-800 dark:text-slate-200">
                        {c.matches[0]?.stage || 'N/A'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Candidate & Explainable AI Screening Report Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-5xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 sm:p-6 shadow-2xl space-y-5 sm:space-y-6">
            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {selectedCandidate.fullName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {selectedCandidate.currentTitle || 'Applicant'} · {selectedCandidate.yearsExperience} yrs ·{' '}
                  {selectedCandidate.highestEducation || 'Education unspecified'} ·{' '}
                  {selectedCandidate.email || 'Email not provided'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeDetailMatch && (
                  <button
                    type="button"
                    onClick={() => exportScreeningReportPdf(selectedCandidate, activeDetailMatch)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1D7AFC] hover:bg-[#1565D8] text-white text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export PDF Report</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteCandidate(selectedCandidate)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Data</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCandidate(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Tabs + Match Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {(
                  [
                    { id: 'report', label: 'AI Screening Report' },
                    { id: 'profile', label: 'Extracted Profile' },
                    { id: 'resume', label: 'Raw Resume Text' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDetailTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      detailTab === t.id
                        ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Screen against another job */}
              <div className="flex items-center gap-2">
                <select
                  value={rescreenJobId}
                  onChange={(e) => setRescreenJobId(e.target.value)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={String(j.id)}>
                      {j.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={rescreening || !rescreenJobId}
                  onClick={handleRescreen}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-500/40 text-indigo-600 dark:text-cyan-400 hover:bg-indigo-500/10 text-xs font-semibold"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{rescreening ? 'Screening...' : 'Screen for Role'}</span>
                </button>
              </div>
            </div>

            {detailTab === 'report' && (
              <>
                {!activeDetailMatch ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
                    This candidate has not been screened against a job yet. Select a role above and click &quot;Screen for Role&quot;.
                  </div>
                ) : (
                  <div className="space-y-6">
                    {selectedCandidate.matches.length > 1 && (
                      <div className="flex flex-wrap gap-2">
                        {selectedCandidate.matches.map((m, idx) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedMatchIdx(idx)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                              selectedMatchIdx === idx
                                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-cyan-400'
                                : 'border-slate-200 dark:border-slate-800 text-slate-500'
                            }`}
                          >
                            {m.jobTitle} ({m.humanOverrideScore ?? m.overallScore}%)
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Top Summary + Radar Chart */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 p-4 h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart
                            data={[
                              { criterion: 'Req. Skills', score: activeDetailMatch.requiredSkillScore },
                              { criterion: 'Pref. Skills', score: activeDetailMatch.preferredSkillScore },
                              { criterion: 'Experience', score: activeDetailMatch.experienceScore },
                              { criterion: 'Education', score: activeDetailMatch.educationScore },
                              { criterion: 'Projects', score: activeDetailMatch.projectScore },
                            ]}
                          >
                            <PolarGrid stroke="rgba(148,163,184,0.22)" />
                            <PolarAngleAxis dataKey="criterion" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                            <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                            <Radar
                              name={selectedCandidate.fullName}
                              dataKey="score"
                              stroke="#6366f1"
                              fill="#6366f1"
                              fillOpacity={0.3}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-500">
                              Match Score · {activeDetailMatch.jobTitle}
                            </span>
                            <span className="font-mono text-2xl font-bold text-indigo-600 dark:text-cyan-400 tabular-nums">
                              {activeDetailMatch.humanOverrideScore ?? activeDetailMatch.overallScore}%
                            </span>
                          </div>
                          <p className="text-sm text-slate-700 dark:text-slate-200 mt-2 leading-relaxed">
                            {activeDetailMatch.screeningResult?.scoreBreakdownExplanation}
                          </p>
                          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1">
                            <p className="text-emerald-600 dark:text-emerald-400">
                              Matched Required:{' '}
                              {(activeDetailMatch.screeningResult?.matchedRequiredSkills || []).join(', ') || 'None'}
                            </p>
                            <p className="text-amber-600 dark:text-amber-400">
                              Missing Required:{' '}
                              {(activeDetailMatch.screeningResult?.missingRequiredSkills || []).join(', ') || 'None'}
                            </p>
                          </div>
                        </div>

                        {/* Human Score Override Form */}
                        <form
                          onSubmit={handleSaveOverride}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-2.5 items-end"
                        >
                          <div className="w-24">
                            <label className="block text-[11px] text-slate-500 mb-1">
                              Human Score
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={overrideScore}
                              onChange={(e) => setOverrideScore(e.target.value)}
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-2.5 py-1.5 text-xs font-mono tabular-nums"
                            />
                          </div>
                          <div className="flex-1 w-full">
                            <label className="block text-[11px] text-slate-500 mb-1">
                              Reviewer Rationale Note
                            </label>
                            <input
                              type="text"
                              value={overrideNote}
                              onChange={(e) => setOverrideNote(e.target.value)}
                              placeholder="Explain manual score adjustment..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={savingOverride}
                            className="px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            {savingOverride ? 'Saving...' : 'Override Score'}
                          </button>
                        </form>
                      </div>
                    </div>

                    {/* Interactive Flashcard Insights (Strengths, Gaps, Facts vs Interpretations) */}
                    {activeDetailMatch.report && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FlipCard
                          heightClass="h-56"
                          front={
                            <div>
                              <p className="text-xs font-medium text-emerald-500">Verified Alignment</p>
                              <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1.5">
                                Key Candidate Strengths
                              </h4>
                              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                                {activeDetailMatch.report.strengths[0] || 'Click to inspect strengths'}
                              </p>
                            </div>
                          }
                          back={
                            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                              {activeDetailMatch.report.strengths.map((s, i) => (
                                <li key={i}>+ {s}</li>
                              ))}
                            </ul>
                          }
                        />

                        <FlipCard
                          heightClass="h-56"
                          front={
                            <div>
                              <p className="text-xs font-medium text-amber-500">Gaps & Follow-Up</p>
                              <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1.5">
                                Potential Gaps to Probe
                              </h4>
                              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                                {activeDetailMatch.report.potentialGaps[0] || 'No major gaps flagged'}
                              </p>
                            </div>
                          }
                          back={
                            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                              {activeDetailMatch.report.potentialGaps.map((g, i) => (
                                <li key={i}>- {g}</li>
                              ))}
                            </ul>
                          }
                        />

                        <FlipCard
                          heightClass="h-56"
                          front={
                            <div>
                              <p className="text-xs font-medium text-cyan-500">Explainability</p>
                              <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1.5">
                                Facts vs. AI Inference
                              </h4>
                              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                                {activeDetailMatch.report.extractedFacts.length} extracted facts ·{' '}
                                {activeDetailMatch.report.aiInterpretations.length} AI notes
                              </p>
                            </div>
                          }
                          back={
                            <div className="space-y-2 text-xs">
                              <p className="font-semibold text-slate-900 dark:text-white">Extracted Facts:</p>
                              {activeDetailMatch.report.extractedFacts.map((f, i) => (
                                <p key={i} className="text-slate-600 dark:text-slate-300">• {f}</p>
                              ))}
                              <p className="font-semibold text-indigo-500 pt-1">AI Interpretations:</p>
                              {activeDetailMatch.report.aiInterpretations.map((a, i) => (
                                <p key={i} className="text-slate-600 dark:text-slate-300">• {a}</p>
                              ))}
                            </div>
                          }
                        />
                      </div>
                    )}

                    {/* Evidence Quotes & Suggested Interview Questions */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                        <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                          Resume Evidence Citations
                        </h4>
                        {(activeDetailMatch.screeningResult?.evidenceQuotes || []).length === 0 ? (
                          <p className="text-xs text-slate-500">No direct quotes recorded.</p>
                        ) : (
                          activeDetailMatch.screeningResult?.evidenceQuotes.map((ev, i) => (
                            <div key={i} className="text-xs border-b border-slate-100 dark:border-slate-800 pb-2.5 last:border-0">
                              <p className="font-semibold text-indigo-600 dark:text-cyan-400">{ev.criterion}</p>
                              <p className="italic text-slate-700 dark:text-slate-300 mt-1">&ldquo;{ev.quote}&rdquo;</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">Source: {ev.source}</p>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                        <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                          Suggested Interview Questions
                        </h4>
                        {(activeDetailMatch.report?.interviewQuestions || []).length === 0 ? (
                          <p className="text-xs text-slate-500">No questions generated yet.</p>
                        ) : (
                          activeDetailMatch.report?.interviewQuestions.map((q, i) => (
                            <div key={i} className="text-xs border-b border-slate-100 dark:border-slate-800 pb-2.5 last:border-0">
                              <p className="font-semibold text-slate-900 dark:text-white">
                                {i + 1}. [{q.category}] {q.question}
                              </p>
                              <p className="text-slate-500 dark:text-slate-400 mt-1">{q.rationale}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {detailTab === 'profile' && (
              <div className="space-y-4 text-sm">
                {selectedCandidate.extractedProfile?.missingFields?.length ? (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                    Missing / Unstated Resume Fields (not fabricated):{' '}
                    {selectedCandidate.extractedProfile.missingFields.join(', ')}
                  </div>
                ) : null}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                    <h4 className="font-display font-semibold text-slate-900 dark:text-white mb-2">
                      Work Experience
                    </h4>
                    {(selectedCandidate.extractedProfile?.workExperience || []).map((w, i) => (
                      <div key={i} className="mb-3 last:mb-0 text-xs">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {w.role} — {w.company}
                        </p>
                        <p className="text-slate-400">{w.duration}</p>
                        <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300">
                          {w.highlights.map((h, hi) => (
                            <li key={hi}>• {h}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
                    <div>
                      <h4 className="font-display font-semibold text-slate-900 dark:text-white mb-2">
                        Education
                      </h4>
                      {(selectedCandidate.extractedProfile?.education || []).map((ed, i) => (
                        <div key={i} className="text-xs mb-2">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">{ed.degree}</p>
                          <p className="text-slate-500">{ed.institution} · {ed.year}</p>
                        </div>
                      ))}
                    </div>
                    <div>
                      <h4 className="font-display font-semibold text-slate-900 dark:text-white mb-2">
                        Projects & Certifications
                      </h4>
                      {(selectedCandidate.extractedProfile?.projects || []).map((p, i) => (
                        <div key={i} className="text-xs mb-2">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">{p.name}</p>
                          <p className="text-slate-600 dark:text-slate-400">{p.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {detailTab === 'resume' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B16] p-4">
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                  <FileText className="w-4 h-4" />
                  <span>{selectedCandidate.resumes[0]?.fileName || 'Resume Document'}</span>
                </div>
                <pre className="whitespace-pre-wrap text-xs font-mono text-slate-700 dark:text-slate-300 leading-relaxed max-h-96 overflow-y-auto">
                  {selectedCandidate.resumes[0]?.rawText || 'No raw text stored.'}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

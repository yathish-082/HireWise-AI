import React, { useMemo, useState } from 'react';
import { ShieldAlert, ArrowRight, Search } from 'lucide-react';
import {
  PIPELINE_STAGES,
  type CandidateProfile,
  type JobOpening,
  type PipelineStage,
} from '../types/hirewise.ts';
import { authFetch } from '../lib/firebase.ts';
import { useToast } from './ToastProvider.tsx';

interface PipelineViewProps {
  candidates: CandidateProfile[];
  jobs: JobOpening[];
  isDemo: boolean;
  onRefresh: () => Promise<void>;
  onDemoMoveStage: (matchId: number, stage: PipelineStage) => void;
}

export function PipelineView({
  candidates,
  jobs,
  isDemo,
  onRefresh,
  onDemoMoveStage,
}: PipelineViewProps) {
  const { pushToast } = useToast();
  const [jobFilter, setJobFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const matchCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates.flatMap((c) =>
      c.matches
        .filter((m) => (jobFilter === 'all' ? true : String(m.jobId) === jobFilter))
        .filter((m) =>
          q
            ? c.fullName.toLowerCase().includes(q) || m.jobTitle.toLowerCase().includes(q)
            : true,
        )
        .map((m) => ({
          match: m,
          candidate: c,
        })),
    );
  }, [candidates, jobFilter, search]);

  const handleStageChange = async (matchId: number, toStage: PipelineStage) => {
    setUpdatingId(matchId);
    try {
      if (isDemo) {
        onDemoMoveStage(matchId, toStage);
        pushToast({ type: 'success', title: `Moved to ${toStage} (Demo)` });
      } else {
        const res = await authFetch(`/api/matches/${matchId}/stage`, {
          method: 'PATCH',
          body: JSON.stringify({ stage: toStage }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Stage update failed');
        pushToast({ type: 'success', title: `Stage updated to ${toStage}` });
        await onRefresh();
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Stage Update Failed',
        message: err instanceof Error ? err.message : 'Could not move candidate stage',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Human Oversight Banner + Filter Controls */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <ShieldAlert className="w-4 h-4 text-cyan-500 shrink-0" />
          <span>
            <strong>Human-Reviewed Pipeline:</strong> AI never automatically rejects candidates. All stage transitions require recruiter confirmation.
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B16] px-3 py-2 sm:py-1.5 w-full sm:w-44">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pipeline..."
              className="bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none w-full"
            />
          </div>

          <select
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            className="w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B16] px-3 py-2 sm:py-1.5 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Jobs</option>
            {jobs.map((j) => (
              <option key={j.id} value={String(j.id)}>
                {j.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Horizontal Scrollable 8-Stage Kanban */}
      <div className="overflow-x-auto pb-4">
        <div className="grid grid-flow-col auto-cols-[260px] gap-4">
          {PIPELINE_STAGES.map((stage) => {
            const stageItems = matchCards.filter((item) => item.match.stage === stage);
            return (
              <div
                key={stage}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#090E1C] p-3 flex flex-col min-h-[420px]"
              >
                <div className="flex items-center justify-between px-1 pb-3 border-b border-slate-200 dark:border-slate-800/80">
                  <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white truncate">
                    {stage}
                  </h3>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {stageItems.length}
                  </span>
                </div>

                <div className="mt-3 space-y-2.5 flex-1">
                  {stageItems.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-8">No candidates</p>
                  ) : (
                    stageItems.map(({ match, candidate }) => {
                      const score = match.humanOverrideScore ?? match.overallScore;
                      return (
                        <div
                          key={match.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                                {candidate.fullName}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {match.jobTitle}
                              </p>
                            </div>
                            <span className="font-mono text-xs font-bold text-[#1D7AFC] dark:text-cyan-400 tabular-nums shrink-0">
                              {score}%
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                            <select
                              disabled={updatingId === match.id}
                              value={match.stage}
                              onChange={(e) =>
                                handleStageChange(match.id, e.target.value as PipelineStage)
                              }
                              aria-label={`Move ${candidate.fullName} stage`}
                              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B16] px-2 py-1 text-[11px] text-slate-800 dark:text-slate-200"
                            >
                              {PIPELINE_STAGES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

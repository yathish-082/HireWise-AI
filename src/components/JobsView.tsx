import React, { useState } from 'react';
import {
  Archive,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
  X,
  Sliders,
} from 'lucide-react';
import type { JobOpening, ScoringWeights } from '../types/hirewise.ts';
import { authFetch } from '../lib/firebase.ts';
import { useToast } from './ToastProvider.tsx';

interface JobsViewProps {
  jobs: JobOpening[];
  isDemo: boolean;
  openCreateSignal?: number;
  onRefresh: () => Promise<void>;
  onDemoCreate: (job: JobOpening) => void;
  onDemoUpdate: (job: JobOpening) => void;
  onDemoDelete: (id: number) => void;
}

const DEFAULT_WEIGHTS: ScoringWeights = {
  requiredSkills: 40,
  preferredSkills: 15,
  experience: 25,
  education: 10,
  projects: 10,
};

export function JobsView({
  jobs,
  isDemo,
  openCreateSignal = 0,
  onRefresh,
  onDemoCreate,
  onDemoUpdate,
  onDemoDelete,
}: JobsViewProps) {
  const { pushToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobOpening | null>(null);
  const [saving, setSaving] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'paused' | 'archived'>('all');

  // Form states
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [location, setLocation] = useState('Remote / Hybrid');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [experienceYears, setExperienceYears] = useState(3);
  const [educationRequirement, setEducationRequirement] = useState(
    "Bachelor's degree in Computer Science or equivalent experience",
  );
  const [summary, setSummary] = useState('');
  const [responsibilitiesText, setResponsibilitiesText] = useState('');
  const [requiredSkillsText, setRequiredSkillsText] = useState('');
  const [preferredSkillsText, setPreferredSkillsText] = useState('');
  const [weights, setWeights] = useState<ScoringWeights>(DEFAULT_WEIGHTS);

  const openCreate = React.useCallback(() => {
    setEditingJob(null);
    setTitle('');
    setDepartment('Engineering');
    setLocation('Remote / Hybrid');
    setEmploymentType('Full-time');
    setExperienceYears(3);
    setEducationRequirement("Bachelor's degree in Computer Science or equivalent experience");
    setSummary('');
    setResponsibilitiesText('');
    setRequiredSkillsText('');
    setPreferredSkillsText('');
    setWeights(DEFAULT_WEIGHTS);
    setAiPrompt('');
    setModalOpen(true);
  }, []);

  React.useEffect(() => {
    if (openCreateSignal > 0) {
      openCreate();
    }
  }, [openCreateSignal, openCreate]);

  const openEdit = (job: JobOpening) => {
    setEditingJob(job);
    setTitle(job.title);
    setDepartment(job.department);
    setLocation(job.location);
    setEmploymentType(job.employmentType);
    setExperienceYears(job.experienceYears);
    setEducationRequirement(job.educationRequirement);
    setSummary(job.summary);
    setResponsibilitiesText((job.responsibilities || []).join('\n'));
    setRequiredSkillsText((job.requiredSkills || []).join(', '));
    setPreferredSkillsText((job.preferredSkills || []).join(', '));
    setWeights(job.scoringWeights || DEFAULT_WEIGHTS);
    setModalOpen(true);
  };

  const handleAiAssist = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    try {
      if (isDemo) {
        setTitle(aiPrompt.trim().slice(0, 60));
        setSummary(
          `Lead design and implementation for ${aiPrompt.trim()} with measurable reliability, clean architecture, and cross-functional collaboration.`,
        );
        setResponsibilitiesText(
          'Architect scalable services and modular user workflows\nCollaborate with product and ML teams on quality benchmarks\nMaintain rigorous testing, documentation, and security standards',
        );
        setRequiredSkillsText('TypeScript, Python, SQL, System Design, REST APIs');
        setPreferredSkillsText('Docker, Cloud Infrastructure, CI/CD');
        pushToast({
          type: 'info',
          title: 'Demo JD Drafted',
          message: 'Sign in with Google for live Gemini Job Description synthesis.',
        });
      } else {
        const res = await authFetch('/api/jobs/ai-assist', {
          method: 'POST',
          body: JSON.stringify({ prompt: aiPrompt, department, location }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gemini assistant failed');
        const g = data.generated;
        setTitle(g.title || '');
        setSummary(g.summary || '');
        setResponsibilitiesText((g.responsibilities || []).join('\n'));
        setRequiredSkillsText((g.requiredSkills || []).join(', '));
        setPreferredSkillsText((g.preferredSkills || []).join(', '));
        setEducationRequirement(g.educationRequirement || educationRequirement);
        setExperienceYears(g.experienceYears ?? 3);
        pushToast({
          type: 'success',
          title: 'Job Description Generated',
          message: 'Review and adjust criteria weights before saving.',
        });
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'AI Assistant Error',
        message: err instanceof Error ? err.message : 'Unable to generate JD',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) {
      pushToast({ type: 'error', title: 'Missing Fields', message: 'Title and summary are required.' });
      return;
    }

    const payload = {
      title: title.trim(),
      department: department.trim(),
      location: location.trim(),
      employmentType,
      experienceYears: Number(experienceYears) || 0,
      educationRequirement: educationRequirement.trim(),
      summary: summary.trim(),
      responsibilities: responsibilitiesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      requiredSkills: requiredSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      preferredSkills: preferredSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      scoringWeights: weights,
    };

    setSaving(true);
    try {
      if (isDemo) {
        if (editingJob) {
          onDemoUpdate({ ...editingJob, ...payload });
        } else {
          onDemoCreate({
            id: Date.now(),
            userId: 1,
            ...payload,
            status: 'open',
            createdAt: new Date().toISOString(),
            candidateCount: 0,
            shortlistedCount: 0,
            avgMatchScore: 0,
          });
        }
        setModalOpen(false);
        pushToast({ type: 'success', title: editingJob ? 'Demo Job Updated' : 'Demo Job Created' });
      } else {
        const res = await authFetch(editingJob ? `/api/jobs/${editingJob.id}` : '/api/jobs', {
          method: editingJob ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to save job');
        setModalOpen(false);
        pushToast({
          type: 'success',
          title: editingJob ? 'Job Opening Updated' : 'Job Opening Published',
        });
        await onRefresh();
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Save Failed',
        message: err instanceof Error ? err.message : 'Unable to save job.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (job: JobOpening, newStatus: string) => {
    try {
      if (isDemo) {
        onDemoUpdate({ ...job, status: newStatus });
        return;
      }
      const res = await authFetch(`/api/jobs/${job.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      pushToast({ type: 'info', title: `Job marked as ${newStatus}` });
      await onRefresh();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Update Failed',
        message: err instanceof Error ? err.message : 'Error updating job status',
      });
    }
  };

  const handleDelete = async (job: JobOpening) => {
    try {
      if (isDemo) {
        onDemoDelete(job.id);
        pushToast({ type: 'info', title: 'Demo Job Deleted' });
        return;
      }
      const res = await authFetch(`/api/jobs/${job.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete job');
      pushToast({ type: 'info', title: `Deleted "${job.title}"` });
      await onRefresh();
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Delete Failed',
        message: err instanceof Error ? err.message : 'Could not delete job',
      });
    }
  };

  const filtered = jobs.filter((j) => (statusFilter === 'all' ? true : j.status === statusFilter));
  const totalWeight =
    weights.requiredSkills +
    weights.preferredSkills +
    weights.experience +
    weights.education +
    weights.projects;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full sm:w-fit overflow-x-auto">
          {(['all', 'open', 'paused', 'archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white dark:bg-[#1D7AFC] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#1D7AFC] hover:bg-[#1565D8] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Job Opening</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No job openings match this filter
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Create a structured role with required skills and customizable screening weights.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
          >
            Create Job Opening
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((job) => (
            <div
              key={job.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {job.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {job.department} · {job.location} · {job.employmentType} · {job.experienceYears}+ yrs ·{' '}
                      <span
                        className={
                          job.status === 'open'
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : 'text-amber-600 dark:text-amber-400 font-medium'
                        }
                      >
                        {job.status}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(job)}
                      aria-label="Edit job"
                      className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleStatusChange(job, job.status === 'archived' ? 'open' : 'archived')
                      }
                      aria-label="Archive or reopen job"
                      className="p-2 rounded-lg text-slate-500 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(job)}
                      aria-label="Delete job"
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed line-clamp-2">
                  {job.summary}
                </p>

                <div className="mt-4 space-y-1.5 text-xs">
                  <p className="text-slate-700 dark:text-slate-300">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Required: </span>
                    {(job.requiredSkills || []).join(' · ') || 'None specified'}
                  </p>
                  {job.preferredSkills?.length > 0 && (
                    <p className="text-slate-600 dark:text-slate-400">
                      <span className="font-medium">Preferred: </span>
                      {job.preferredSkills.join(' · ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>{job.candidateCount ?? 0} candidates screened</span>
                <span>Avg Match: {job.avgMatchScore ?? 0}%</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
          <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {editingJob ? 'Edit Job Opening' : 'Create Job Opening'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Gemini JD Assistant */}
            <div className="mt-4 rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-4">
              <label className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Job Description Assistant</span>
              </label>
              <div className="mt-2 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g. Senior Backend Engineer for distributed payments in Go and Postgres"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  disabled={aiLoading || !aiPrompt.trim()}
                  onClick={handleAiAssist}
                  className="px-4 py-2 rounded-lg bg-[#1D7AFC] hover:bg-[#1565D8] disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {aiLoading ? 'Drafting...' : 'Draft with Gemini'}
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Job Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Min Years Exp
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Type
                    </label>
                    <select
                      value={employmentType}
                      onChange={(e) => setEmploymentType(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                    >
                      <option>Full-time</option>
                      <option>Contract</option>
                      <option>Internship</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Education Requirement
                </label>
                <input
                  type="text"
                  value={educationRequirement}
                  onChange={(e) => setEducationRequirement(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Role Summary
                </label>
                <textarea
                  rows={3}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Required Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={requiredSkillsText}
                    onChange={(e) => setRequiredSkillsText(e.target.value)}
                    placeholder="TypeScript, React, PostgreSQL"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Preferred Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={preferredSkillsText}
                    onChange={(e) => setPreferredSkillsText(e.target.value)}
                    placeholder="Docker, Three.js, Vertex AI"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Key Responsibilities (one per line)
                </label>
                <textarea
                  rows={3}
                  value={responsibilitiesText}
                  onChange={(e) => setResponsibilitiesText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              {/* Configurable Scoring Weights */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Screening Criteria Weights</span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    Total Weight: {totalWeight} (auto-normalized to 100%)
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {(
                    [
                      ['requiredSkills', 'Req. Skills'],
                      ['preferredSkills', 'Pref. Skills'],
                      ['experience', 'Experience'],
                      ['education', 'Education'],
                      ['projects', 'Projects'],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key}>
                      <label className="block text-[11px] text-slate-500 mb-1">{label}</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={weights[key]}
                        onChange={(e) =>
                          setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) || 0 }))
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B16] px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#1D7AFC] hover:bg-[#1565D8] disabled:opacity-60 text-white text-xs font-semibold"
                >
                  {saving ? 'Saving...' : editingJob ? 'Save Changes' : 'Publish Job Opening'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

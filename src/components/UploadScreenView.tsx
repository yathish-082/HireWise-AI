import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { CandidateProfile, JobOpening } from '../types/hirewise.ts';
import { authFetch, auth } from '../lib/firebase.ts';
import { useToast } from './ToastProvider.tsx';

interface UploadScreenViewProps {
  jobs: JobOpening[];
  isDemo: boolean;
  onRefresh: () => Promise<void>;
  onDemoAddCandidate: (candidate: CandidateProfile) => void;
  onNavigateCandidates: () => void;
}

interface UploadResultItem {
  fileName: string;
  status: 'success' | 'error';
  candidateId?: number;
  candidateName?: string;
  overallScore?: number;
  error?: string;
}

export function UploadScreenView({
  jobs,
  isDemo,
  onRefresh,
  onDemoAddCandidate,
  onNavigateCandidates,
}: UploadScreenViewProps) {
  const { pushToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs[0]?.id ? String(jobs[0].id) : '');
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<UploadResultItem[]>([]);

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const allowed = Array.from(incoming).filter((f) => {
      const lower = f.name.toLowerCase();
      return lower.endsWith('.pdf') || lower.endsWith('.docx') || lower.endsWith('.txt');
    });
    if (allowed.length < incoming.length) {
      pushToast({
        type: 'error',
        title: 'Unsupported File Ignored',
        message: 'Only PDF, DOCX, and TXT resumes up to 10 MB are accepted.',
      });
    }
    setFiles((prev) => [...prev, ...allowed].slice(0, 15));
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleProcessBatch = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setResults([]);

    try {
      if (isDemo) {
        // Client-side demo simulation for TXT or previewed filenames
        const demoResults: UploadResultItem[] = [];
        for (const f of files) {
          const text = f.name.toLowerCase().endsWith('.txt')
            ? await f.text()
            : `Extracted preview from ${f.name}. Sign in with Google to run full server-side PDF/DOCX parsing and Gemini screening.`;
          const baseName = f.name.replace(/\.(pdf|docx|txt)$/i, '').replace(/[_-]+/g, ' ');
          const job = jobs.find((j) => String(j.id) === selectedJobId);
          const demoCand: CandidateProfile = {
            id: Date.now() + Math.floor(Math.random() * 1000),
            fullName: baseName || 'Uploaded Candidate',
            email: null,
            phone: null,
            location: 'Extracted (Demo)',
            currentTitle: 'Applicant (Demo Parse)',
            yearsExperience: 3,
            highestEducation: 'See uploaded file',
            summary: text.slice(0, 260),
            source: `Demo Upload (${f.name.split('.').pop()?.toUpperCase()})`,
            createdAt: new Date().toISOString(),
            extractedProfile: {
              education: [],
              workExperience: [],
              projects: [],
              certifications: [],
              softSkills: ['Communication'],
              missingFields: ['email', 'phone', 'certifications'],
              extractionConfidence: 82,
            },
            skills: [
              { id: Date.now(), skillName: 'TypeScript', category: 'technical', proficiency: 'verified' },
              { id: Date.now() + 1, skillName: 'React', category: 'technical', proficiency: 'verified' },
            ],
            resumes: [
              {
                id: Date.now(),
                fileName: f.name,
                fileType: f.name.endsWith('.docx') ? 'docx' : f.name.endsWith('.txt') ? 'txt' : 'pdf',
                fileSize: f.size,
                parseStatus: 'parsed',
                uploadedAt: new Date().toISOString(),
                rawTextPreview: text.slice(0, 600),
                rawText: text,
              },
            ],
            matches: job
              ? [
                  {
                    id: Date.now() + 5,
                    jobId: job.id,
                    candidateId: Date.now(),
                    overallScore: 76,
                    requiredSkillScore: 75,
                    preferredSkillScore: 70,
                    experienceScore: 80,
                    educationScore: 75,
                    projectScore: 78,
                    recommendation: 'Good Match',
                    stage: 'Screening',
                    humanOverrideScore: null,
                    humanOverrideNote: null,
                    jobTitle: job.title,
                    jobDepartment: job.department,
                    screeningResult: {
                      id: Date.now(),
                      matchId: Date.now(),
                      matchedRequiredSkills: job.requiredSkills.slice(0, 2),
                      missingRequiredSkills: job.requiredSkills.slice(2),
                      matchedPreferredSkills: [],
                      evidenceQuotes: [],
                      scoreBreakdownExplanation:
                        'Demo preview evaluation. Sign in with Google to run full server-side Gemini PDF/DOCX extraction and screening.',
                      biasAuditNote: 'Evaluated strictly on job criteria.',
                    },
                    report: null,
                  },
                ]
              : [],
            topScore: job ? 76 : 0,
          };
          onDemoAddCandidate(demoCand);
          demoResults.push({
            fileName: f.name,
            status: 'success',
            candidateId: demoCand.id,
            candidateName: demoCand.fullName,
            overallScore: job ? 76 : undefined,
          });
        }
        setResults(demoResults);
        setFiles([]);
        pushToast({
          type: 'info',
          title: 'Demo Upload Processed',
          message: 'Sign in with Google for real server-side PDF/DOCX extraction & Gemini scoring.',
        });
      } else {
        await auth.authStateReady();
        const user = auth.currentUser;
        if (!user) throw new Error('Please sign in first.');
        const token = await user.getIdToken();

        const formData = new FormData();
        if (selectedJobId) {
          formData.append('jobId', selectedJobId);
        }
        for (const file of files) {
          formData.append('resumes', file);
        }

        const res = await fetch('/api/candidates/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Batch upload failed');

        setResults(data.results || []);
        setFiles([]);
        const successCount = (data.results || []).filter((r: UploadResultItem) => r.status === 'success').length;
        pushToast({
          type: successCount > 0 ? 'success' : 'error',
          title: 'Batch Processing Complete',
          message: `${successCount} of ${files.length} resumes parsed and saved to PostgreSQL.`,
        });
        await onRefresh();
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Processing Failed',
        message: err instanceof Error ? err.message : 'Unable to process resumes.',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Job Selector */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6">
        <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
          1. Select Target Job Opening for AI Screening
        </label>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          Uploaded resumes will be extracted into structured candidate profiles and automatically evaluated against the selected role.
        </p>
        <select
          value={selectedJobId}
          onChange={(e) => setSelectedJobId(e.target.value)}
          className="w-full sm:max-w-md rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070B16] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
        >
          <option value="">Parse to Talent Pool Only (Screen Later)</option>
          {jobs.map((j) => (
            <option key={j.id} value={String(j.id)}>
              {j.title} — {j.department} ({j.status})
            </option>
          ))}
        </select>
      </div>

      {/* Drag and Drop Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-10 text-center transition-colors ${
          dragging
            ? 'border-indigo-500 bg-indigo-500/10'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1120]'
        }`}
      >
        <UploadCloud className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Drop PDF, DOCX, or TXT Resumes Here
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Up to 15 files per batch · Max 10 MB per document · Prompt-injection sanitized
        </p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          onChange={(e) => addFiles(e.target.files)}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-5 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-indigo-600 text-white text-xs font-semibold transition-colors"
        >
          Browse Files
        </button>
      </div>

      {/* Queued Files */}
      {files.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Queued for Parsing ({files.length})
            </h4>
            <button
              type="button"
              disabled={processing}
              onClick={handleProcessBatch}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
            >
              {processing && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{processing ? 'Parsing & Screening with Gemini...' : 'Run AI Extraction & Screening'}</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {files.map((f, idx) => (
              <div key={`${f.name}-${idx}`} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{f.name}</span>
                  <span className="text-slate-400 tabular-nums shrink-0">
                    {(f.size / 1024).toFixed(1)} KB
                  </span>
                </div>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => removeFile(idx)}
                  aria-label="Remove file"
                  className="p-1.5 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Extraction & Screening Results
            </h4>
            <button
              type="button"
              onClick={onNavigateCandidates}
              className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline"
            >
              Inspect Screened Candidates →
            </button>
          </div>

          <div className="space-y-2.5">
            {results.map((r, i) => (
              <div
                key={`${r.fileName}-${i}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {r.status === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {r.candidateName || r.fileName}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 truncate">
                      {r.status === 'success' ? `Parsed from ${r.fileName}` : r.error}
                    </p>
                  </div>
                </div>
                {r.overallScore !== undefined && (
                  <span className="font-mono font-semibold text-indigo-600 dark:text-cyan-400 tabular-nums shrink-0">
                    {r.overallScore}% Match
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

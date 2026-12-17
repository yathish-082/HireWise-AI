export const PIPELINE_STAGES = [
  'New Applications',
  'Resume Processing',
  'Screening',
  'Under Review',
  'Shortlisted',
  'Interview',
  'Selected',
  'Rejected',
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export interface ScoringWeights {
  requiredSkills: number;
  preferredSkills: number;
  experience: number;
  education: number;
  projects: number;
}

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: 'admin' | 'recruiter' | string;
  status: string;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface RecruiterProfile {
  id: number;
  userId: number;
  department: string | null;
  title: string | null;
  organization: string | null;
  phone: string | null;
  retentionDays: number;
  preferences: {
    theme?: 'dark' | 'light';
    emailAlerts?: boolean;
    defaultMinScore?: number;
  } | null;
}

export interface JobOpening {
  id: number;
  userId: number;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  experienceYears: number;
  educationRequirement: string;
  summary: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  scoringWeights: ScoringWeights;
  status: 'open' | 'paused' | 'archived' | string;
  createdAt: string;
  candidateCount?: number;
  shortlistedCount?: number;
  avgMatchScore?: number;
}

export interface EducationEntry {
  degree: string;
  institution: string;
  year: string;
  field: string;
}

export interface ExperienceEntry {
  role: string;
  company: string;
  duration: string;
  highlights: string[];
}

export interface ProjectEntry {
  name: string;
  description: string;
  technologies: string[];
}

export interface EvidenceQuote {
  criterion: string;
  quote: string;
  source: string;
}

export interface InterviewQuestion {
  category: string;
  question: string;
  rationale: string;
}

export interface ScreeningResult {
  id: number;
  matchId: number;
  matchedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedPreferredSkills: string[];
  evidenceQuotes: EvidenceQuote[];
  scoreBreakdownExplanation: string;
  biasAuditNote: string;
}

export interface ScreeningReport {
  id: number;
  matchId: number;
  extractedFacts: string[];
  aiInterpretations: string[];
  strengths: string[];
  potentialGaps: string[];
  interviewQuestions: InterviewQuestion[];
  executiveSummary: string;
  generatedAt: string;
}

export interface CandidateMatch {
  id: number;
  jobId: number;
  candidateId: number;
  overallScore: number;
  requiredSkillScore: number;
  preferredSkillScore: number;
  experienceScore: number;
  educationScore: number;
  projectScore: number;
  recommendation: string;
  stage: PipelineStage | string;
  humanOverrideScore: number | null;
  humanOverrideNote: string | null;
  jobTitle: string;
  jobDepartment: string;
  screeningResult: ScreeningResult | null;
  report: ScreeningReport | null;
  updatedAt?: string;
}

export interface CandidateProfile {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  location: string | null;
  currentTitle: string | null;
  yearsExperience: number;
  highestEducation: string | null;
  summary: string | null;
  source: string;
  createdAt: string;
  extractedProfile: {
    education: EducationEntry[];
    workExperience: ExperienceEntry[];
    projects: ProjectEntry[];
    certifications: string[];
    softSkills: string[];
    missingFields: string[];
    extractionConfidence: number;
  } | null;
  skills: Array<{
    id: number;
    skillName: string;
    category: string;
    proficiency: string;
  }>;
  resumes: Array<{
    id: number;
    fileName: string;
    fileType: string;
    fileSize: number;
    parseStatus: string;
    uploadedAt: string;
    rawTextPreview: string;
    rawText: string;
  }>;
  matches: CandidateMatch[];
  topScore: number;
}

export interface DashboardSnapshot {
  kpis: {
    totalCandidates: number;
    activeJobs: number;
    totalJobs: number;
    resumesProcessed: number;
    awaitingReview: number;
    shortlistedCount: number;
    avgMatchScore: number;
  };
  stageCounts: Array<{ stage: string; count: number }>;
  topSkills: Array<{ skill: string; count: number }>;
  scoreBuckets: Array<{ range: string; count: number }>;
  recentJobs: JobOpening[];
  topMatches: Array<
    CandidateMatch & {
      candidateName: string;
      candidateTitle: string | null;
      candidateYears: number;
      candidateSkills: string[];
    }
  >;
  recentActivities: Array<{
    id: number;
    action: string;
    entityType: string;
    details: string;
    createdAt: string;
  }>;
}

export interface AdminOverviewData {
  users: DbUser[];
  logs: Array<{
    id: number;
    userId: number | null;
    action: string;
    entityType: string;
    details: string;
    createdAt: string;
  }>;
  totals: {
    users: number;
    jobs: number;
    candidates: number;
    screenings: number;
  };
  settings: Array<{
    id: number;
    key: string;
    value: Record<string, unknown>;
    updatedAt: string;
  }>;
}

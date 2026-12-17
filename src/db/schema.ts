import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface ScoringWeights {
  requiredSkills: number;
  preferredSkills: number;
  experience: number;
  education: number;
  projects: number;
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

// 1. users
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    fullName: text('full_name').default('Recruiter'),
    avatarUrl: text('avatar_url'),
    role: text('role').notNull().default('recruiter'), // 'admin' | 'recruiter'
    status: text('status').notNull().default('active'), // 'active' | 'suspended'
    lastLoginAt: timestamp('last_login_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (t) => [index('users_email_idx').on(t.email)],
);

// 2. recruiter_profiles
export const recruiterProfiles = pgTable('recruiter_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  department: text('department').default('Talent Acquisition'),
  title: text('title').default('Senior Technical Recruiter'),
  organization: text('organization').default('HireWise Talent Team'),
  phone: text('phone'),
  retentionDays: integer('retention_days').notNull().default(90),
  preferences: jsonb('preferences').$type<{
    theme?: 'dark' | 'light';
    emailAlerts?: boolean;
    defaultMinScore?: number;
  }>().default({ theme: 'dark', emailAlerts: true, defaultMinScore: 70 }),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 3. jobs
export const jobs = pgTable(
  'jobs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    department: text('department').notNull(),
    location: text('location').notNull(),
    employmentType: text('employment_type').notNull().default('Full-time'),
    experienceYears: integer('experience_years').notNull().default(2),
    educationRequirement: text('education_requirement').notNull().default("Bachelor's degree in Computer Science or related field"),
    summary: text('summary').notNull(),
    responsibilities: jsonb('responsibilities').$type<string[]>().notNull().default([]),
    requiredSkills: jsonb('required_skills').$type<string[]>().notNull().default([]),
    preferredSkills: jsonb('preferred_skills').$type<string[]>().notNull().default([]),
    scoringWeights: jsonb('scoring_weights').$type<ScoringWeights>().notNull().default({
      requiredSkills: 40,
      preferredSkills: 15,
      experience: 25,
      education: 10,
      projects: 10,
    }),
    status: text('status').notNull().default('open'), // 'open' | 'paused' | 'archived'
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (t) => [index('jobs_user_status_idx').on(t.userId, t.status)],
);

// 4. candidates
export const candidates = pgTable(
  'candidates',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    fullName: text('full_name').notNull(),
    email: text('email'),
    phone: text('phone'),
    location: text('location'),
    currentTitle: text('current_title'),
    yearsExperience: integer('years_experience').notNull().default(0),
    highestEducation: text('highest_education'),
    summary: text('summary'),
    source: text('source').notNull().default('Resume Upload'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (t) => [index('candidates_user_idx').on(t.userId)],
);

// 5. resumes
export const resumes = pgTable(
  'resumes',
  {
    id: serial('id').primaryKey(),
    candidateId: integer('candidate_id')
      .references(() => candidates.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    fileName: text('file_name').notNull(),
    fileType: text('file_type').notNull(), // 'pdf' | 'docx' | 'txt'
    fileSize: integer('file_size').notNull(),
    rawText: text('raw_text').notNull(),
    parseStatus: text('parse_status').notNull().default('parsed'), // 'processing' | 'parsed' | 'failed'
    uploadedAt: timestamp('uploaded_at').defaultNow(),
  },
  (t) => [index('resumes_candidate_idx').on(t.candidateId)],
);

// 6. extracted_candidate_profiles
export const extractedCandidateProfiles = pgTable('extracted_candidate_profiles', {
  id: serial('id').primaryKey(),
  candidateId: integer('candidate_id')
    .references(() => candidates.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  resumeId: integer('resume_id').references(() => resumes.id, { onDelete: 'cascade' }),
  education: jsonb('education').$type<EducationEntry[]>().notNull().default([]),
  workExperience: jsonb('work_experience').$type<ExperienceEntry[]>().notNull().default([]),
  projects: jsonb('projects').$type<ProjectEntry[]>().notNull().default([]),
  certifications: jsonb('certifications').$type<string[]>().notNull().default([]),
  softSkills: jsonb('soft_skills').$type<string[]>().notNull().default([]),
  missingFields: jsonb('missing_fields').$type<string[]>().notNull().default([]),
  extractionConfidence: integer('extraction_confidence').notNull().default(90),
  extractedAt: timestamp('extracted_at').defaultNow(),
});

// 7. candidate_skills
export const candidateSkills = pgTable(
  'candidate_skills',
  {
    id: serial('id').primaryKey(),
    candidateId: integer('candidate_id')
      .references(() => candidates.id, { onDelete: 'cascade' })
      .notNull(),
    skillName: text('skill_name').notNull(),
    category: text('category').notNull().default('technical'), // 'technical' | 'soft' | 'certification'
    proficiency: text('proficiency').notNull().default('verified'),
  },
  (t) => [index('candidate_skills_candidate_idx').on(t.candidateId)],
);

// 8. candidate_job_matches
export const candidateJobMatches = pgTable(
  'candidate_job_matches',
  {
    id: serial('id').primaryKey(),
    jobId: integer('job_id')
      .references(() => jobs.id, { onDelete: 'cascade' })
      .notNull(),
    candidateId: integer('candidate_id')
      .references(() => candidates.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    overallScore: integer('overall_score').notNull(),
    requiredSkillScore: integer('required_skill_score').notNull(),
    preferredSkillScore: integer('preferred_skill_score').notNull(),
    experienceScore: integer('experience_score').notNull(),
    educationScore: integer('education_score').notNull(),
    projectScore: integer('project_score').notNull(),
    recommendation: text('recommendation').notNull().default('Good Match'),
    stage: text('stage').notNull().default('Screening'),
    humanOverrideScore: integer('human_override_score'),
    humanOverrideNote: text('human_override_note'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (t) => [
    index('matches_job_idx').on(t.jobId),
    index('matches_candidate_idx').on(t.candidateId),
    index('matches_user_stage_idx').on(t.userId, t.stage),
  ],
);

// 9. screening_results
export const screeningResults = pgTable('screening_results', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id')
    .references(() => candidateJobMatches.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  matchedRequiredSkills: jsonb('matched_required_skills').$type<string[]>().notNull().default([]),
  missingRequiredSkills: jsonb('missing_required_skills').$type<string[]>().notNull().default([]),
  matchedPreferredSkills: jsonb('matched_preferred_skills').$type<string[]>().notNull().default([]),
  evidenceQuotes: jsonb('evidence_quotes').$type<EvidenceQuote[]>().notNull().default([]),
  scoreBreakdownExplanation: text('score_breakdown_explanation').notNull(),
  biasAuditNote: text('bias_audit_note').notNull().default('Evaluated strictly on job-related skills, experience, education, and project evidence.'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 10. screening_reports
export const screeningReports = pgTable('screening_reports', {
  id: serial('id').primaryKey(),
  matchId: integer('match_id')
    .references(() => candidateJobMatches.id, { onDelete: 'cascade' })
    .notNull(),
  candidateId: integer('candidate_id')
    .references(() => candidates.id, { onDelete: 'cascade' })
    .notNull(),
  jobId: integer('job_id')
    .references(() => jobs.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  extractedFacts: jsonb('extracted_facts').$type<string[]>().notNull().default([]),
  aiInterpretations: jsonb('ai_interpretations').$type<string[]>().notNull().default([]),
  strengths: jsonb('strengths').$type<string[]>().notNull().default([]),
  potentialGaps: jsonb('potential_gaps').$type<string[]>().notNull().default([]),
  interviewQuestions: jsonb('interview_questions').$type<InterviewQuestion[]>().notNull().default([]),
  executiveSummary: text('executive_summary').notNull(),
  generatedAt: timestamp('generated_at').defaultNow(),
});

// 11. recruitment_stages
export const recruitmentStages = pgTable(
  'recruitment_stages',
  {
    id: serial('id').primaryKey(),
    matchId: integer('match_id')
      .references(() => candidateJobMatches.id, { onDelete: 'cascade' })
      .notNull(),
    candidateId: integer('candidate_id')
      .references(() => candidates.id, { onDelete: 'cascade' })
      .notNull(),
    jobId: integer('job_id')
      .references(() => jobs.id, { onDelete: 'cascade' })
      .notNull(),
    fromStage: text('from_stage'),
    toStage: text('to_stage').notNull(),
    changedByUserId: integer('changed_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    note: text('note'),
    changedAt: timestamp('changed_at').defaultNow(),
  },
  (t) => [index('stages_match_idx').on(t.matchId)],
);

// 12. activity_logs
export const activityLogs = pgTable(
  'activity_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id'),
    details: text('details').notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (t) => [index('activity_user_idx').on(t.userId)],
);

// 13. system_settings
export const systemSettings = pgTable('system_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull(),
  isPublic: boolean('is_public').notNull().default(false),
  updatedByUserId: integer('updated_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(recruiterProfiles, { fields: [users.id], references: [recruiterProfiles.userId] }),
  jobs: many(jobs),
  candidates: many(candidates),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  recruiter: one(users, { fields: [jobs.userId], references: [users.id] }),
  matches: many(candidateJobMatches),
}));

export const candidatesRelations = relations(candidates, ({ one, many }) => ({
  recruiter: one(users, { fields: [candidates.userId], references: [users.id] }),
  resumes: many(resumes),
  extractedProfile: one(extractedCandidateProfiles, {
    fields: [candidates.id],
    references: [extractedCandidateProfiles.candidateId],
  }),
  skills: many(candidateSkills),
  matches: many(candidateJobMatches),
}));

export const matchesRelations = relations(candidateJobMatches, ({ one, many }) => ({
  job: one(jobs, { fields: [candidateJobMatches.jobId], references: [jobs.id] }),
  candidate: one(candidates, { fields: [candidateJobMatches.candidateId], references: [candidates.id] }),
  screeningResult: one(screeningResults, {
    fields: [candidateJobMatches.id],
    references: [screeningResults.matchId],
  }),
  reports: many(screeningReports),
  stageHistory: many(recruitmentStages),
}));

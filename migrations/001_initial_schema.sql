-- HireWise AI Initial PostgreSQL Schema Migration
-- Compatible with PostgreSQL 15+ (Cloud SQL / Supabase / Neon)

CREATE TABLE IF NOT EXISTS "users" (
  "id" serial PRIMARY KEY NOT NULL,
  "uid" text NOT NULL UNIQUE,
  "email" text NOT NULL,
  "full_name" text DEFAULT 'Recruiter',
  "avatar_url" text,
  "role" text NOT NULL DEFAULT 'recruiter',
  "status" text NOT NULL DEFAULT 'active',
  "last_login_at" timestamp DEFAULT now(),
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "recruiter_profiles" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
  "department" text DEFAULT 'Talent Acquisition',
  "title" text DEFAULT 'Senior Technical Recruiter',
  "organization" text DEFAULT 'HireWise Talent Team',
  "phone" text,
  "retention_days" integer NOT NULL DEFAULT 90,
  "preferences" jsonb DEFAULT '{"theme":"dark","emailAlerts":true,"defaultMinScore":70}'::jsonb,
  "updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "jobs" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "department" text NOT NULL,
  "location" text NOT NULL,
  "employment_type" text NOT NULL DEFAULT 'Full-time',
  "experience_years" integer NOT NULL DEFAULT 2,
  "education_requirement" text NOT NULL DEFAULT 'Bachelor''s degree in Computer Science or related field',
  "summary" text NOT NULL,
  "responsibilities" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "required_skills" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "preferred_skills" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "scoring_weights" jsonb NOT NULL DEFAULT '{"requiredSkills":40,"preferredSkills":15,"experience":25,"education":10,"projects":10}'::jsonb,
  "status" text NOT NULL DEFAULT 'open',
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "candidates" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "full_name" text NOT NULL,
  "email" text,
  "phone" text,
  "location" text,
  "current_title" text,
  "years_experience" integer NOT NULL DEFAULT 0,
  "highest_education" text,
  "summary" text,
  "source" text NOT NULL DEFAULT 'Resume Upload',
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "resumes" (
  "id" serial PRIMARY KEY NOT NULL,
  "candidate_id" integer NOT NULL REFERENCES "candidates"("id") ON DELETE CASCADE,
  "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "file_name" text NOT NULL,
  "file_type" text NOT NULL,
  "file_size" integer NOT NULL,
  "raw_text" text NOT NULL,
  "parse_status" text NOT NULL DEFAULT 'parsed',
  "uploaded_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "extracted_candidate_profiles" (
  "id" serial PRIMARY KEY NOT NULL,
  "candidate_id" integer NOT NULL UNIQUE REFERENCES "candidates"("id") ON DELETE CASCADE,
  "resume_id" integer REFERENCES "resumes"("id") ON DELETE CASCADE,
  "education" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "work_experience" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "projects" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "certifications" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "soft_skills" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "missing_fields" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "extraction_confidence" integer NOT NULL DEFAULT 90,
  "extracted_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "candidate_skills" (
  "id" serial PRIMARY KEY NOT NULL,
  "candidate_id" integer NOT NULL REFERENCES "candidates"("id") ON DELETE CASCADE,
  "skill_name" text NOT NULL,
  "category" text NOT NULL DEFAULT 'technical',
  "proficiency" text NOT NULL DEFAULT 'verified'
);

CREATE TABLE IF NOT EXISTS "candidate_job_matches" (
  "id" serial PRIMARY KEY NOT NULL,
  "job_id" integer NOT NULL REFERENCES "jobs"("id") ON DELETE CASCADE,
  "candidate_id" integer NOT NULL REFERENCES "candidates"("id") ON DELETE CASCADE,
  "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "overall_score" integer NOT NULL,
  "required_skill_score" integer NOT NULL,
  "preferred_skill_score" integer NOT NULL,
  "experience_score" integer NOT NULL,
  "education_score" integer NOT NULL,
  "project_score" integer NOT NULL,
  "recommendation" text NOT NULL DEFAULT 'Good Match',
  "stage" text NOT NULL DEFAULT 'Screening',
  "human_override_score" integer,
  "human_override_note" text,
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "screening_results" (
  "id" serial PRIMARY KEY NOT NULL,
  "match_id" integer NOT NULL UNIQUE REFERENCES "candidate_job_matches"("id") ON DELETE CASCADE,
  "matched_required_skills" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "missing_required_skills" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "matched_preferred_skills" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "evidence_quotes" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "score_breakdown_explanation" text NOT NULL,
  "bias_audit_note" text NOT NULL DEFAULT 'Evaluated strictly on job-related skills, experience, education, and project evidence.',
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "screening_reports" (
  "id" serial PRIMARY KEY NOT NULL,
  "match_id" integer NOT NULL REFERENCES "candidate_job_matches"("id") ON DELETE CASCADE,
  "candidate_id" integer NOT NULL REFERENCES "candidates"("id") ON DELETE CASCADE,
  "job_id" integer NOT NULL REFERENCES "jobs"("id") ON DELETE CASCADE,
  "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "extracted_facts" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "ai_interpretations" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "strengths" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "potential_gaps" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "interview_questions" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "executive_summary" text NOT NULL,
  "generated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "recruitment_stages" (
  "id" serial PRIMARY KEY NOT NULL,
  "match_id" integer NOT NULL REFERENCES "candidate_job_matches"("id") ON DELETE CASCADE,
  "candidate_id" integer NOT NULL REFERENCES "candidates"("id") ON DELETE CASCADE,
  "job_id" integer NOT NULL REFERENCES "jobs"("id") ON DELETE CASCADE,
  "from_stage" text,
  "to_stage" text NOT NULL,
  "changed_by_user_id" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "note" text,
  "changed_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "activity_logs" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "action" text NOT NULL,
  "entity_type" text NOT NULL,
  "entity_id" integer,
  "details" text NOT NULL,
  "metadata" jsonb,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "system_settings" (
  "id" serial PRIMARY KEY NOT NULL,
  "key" text NOT NULL UNIQUE,
  "value" jsonb NOT NULL,
  "is_public" boolean NOT NULL DEFAULT false,
  "updated_by_user_id" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "updated_at" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "users_email_idx" ON "users" ("email");
CREATE INDEX IF NOT EXISTS "jobs_user_status_idx" ON "jobs" ("user_id", "status");
CREATE INDEX IF NOT EXISTS "candidates_user_idx" ON "candidates" ("user_id");
CREATE INDEX IF NOT EXISTS "resumes_candidate_idx" ON "resumes" ("candidate_id");
CREATE INDEX IF NOT EXISTS "candidate_skills_candidate_idx" ON "candidate_skills" ("candidate_id");
CREATE INDEX IF NOT EXISTS "matches_job_idx" ON "candidate_job_matches" ("job_id");
CREATE INDEX IF NOT EXISTS "matches_candidate_idx" ON "candidate_job_matches" ("candidate_id");
CREATE INDEX IF NOT EXISTS "matches_user_stage_idx" ON "candidate_job_matches" ("user_id", "stage");
CREATE INDEX IF NOT EXISTS "stages_match_idx" ON "recruitment_stages" ("match_id");
CREATE INDEX IF NOT EXISTS "activity_user_idx" ON "activity_logs" ("user_id");

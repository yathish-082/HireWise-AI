import express from 'express';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { eq, sql } from 'drizzle-orm';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { db, isDatabaseConfigured } from './src/db/index.ts';
import {
  candidateJobMatches,
  candidates,
  extractedCandidateProfiles,
  jobs,
  recruitmentStages,
  resumes,
  screeningReports,
  systemSettings,
  users,
} from './src/db/schema.ts';
import {
  createJobForUser,
  deleteCandidateForUser,
  deleteJobForUser,
  getAdminOverview,
  getCandidatesWithMatches,
  getDashboardSnapshot,
  getJobsForUser,
  getOrCreateRecruiterProfile,
  overrideMatchScore,
  PIPELINE_STAGES,
  saveCandidateFromParsedResume,
  saveScreeningMatchAndReport,
  seedSampleWorkspaceForUser,
  updateJobForUser,
  updateMatchStage,
  updateRecruiterProfile,
} from './src/db/queries.ts';
import { extractResumeDocument } from './src/lib/document-parser.ts';
import {
  runCandidateScreeningPipeline,
  runExploreAnalyticsAgent,
  runJobDescriptionAgent,
  runResumeParsingAgent,
} from './src/lib/ai-agents.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '10mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per file
    files: 15,
  },
});

// Public Health Check
app.get('/api/health', async (_req, res) => {
  let dbHealthy = false;
  let dbReason: string | undefined;
  if (!isDatabaseConfigured()) {
    dbReason = 'PostgreSQL environment variables (SQL_HOST or DATABASE_URL) are not configured.';
  } else {
    try {
      await db.execute(sql`SELECT 1`);
      dbHealthy = true;
    } catch (err) {
      console.error('Health DB check error:', err);
      dbReason = err instanceof Error ? err.message : 'Database connection failed';
    }
  }
  res.json({
    status: dbHealthy ? 'healthy' : 'degraded',
    database: dbHealthy ? 'connected' : 'unavailable',
    databaseNote: dbReason,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Auth & Recruiter Profile
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const profile = await getOrCreateRecruiterProfile(dbUser.id);
    res.json({ user: dbUser, profile });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load profile' });
  }
});

app.patch('/api/auth/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const updatedProfile = await updateRecruiterProfile(dbUser.id, req.body);
    const refreshedUser = await db.select().from(users).where(eq(users.id, dbUser.id)).limit(1);
    res.json({ user: refreshedUser[0], profile: updatedProfile });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update profile' });
  }
});

// Dashboard Snapshot
app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const snapshot = await getDashboardSnapshot(dbUser.id, dbUser.role === 'admin');
    res.json(snapshot);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to fetch dashboard' });
  }
});

// Jobs CRUD + Gemini JD Assistant
app.get('/api/jobs', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const list = await getJobsForUser(dbUser.id, dbUser.role === 'admin');
    res.json({ jobs: list });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to fetch jobs' });
  }
});

app.post('/api/jobs', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    if (!req.body?.title || !req.body?.summary) {
      res.status(400).json({ error: 'Job title and summary are required.' });
      return;
    }
    const created = await createJobForUser(dbUser.id, req.body);
    res.status(201).json({ job: created });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create job' });
  }
});

app.patch('/api/jobs/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId)) {
      res.status(400).json({ error: 'Invalid job ID.' });
      return;
    }
    const updated = await updateJobForUser(dbUser.id, dbUser.role === 'admin', jobId, req.body);
    if (!updated) {
      res.status(404).json({ error: 'Job not found or access denied.' });
      return;
    }
    res.json({ job: updated });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update job' });
  }
});

app.delete('/api/jobs/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const jobId = Number(req.params.id);
    const ok = await deleteJobForUser(dbUser.id, dbUser.role === 'admin', jobId);
    if (!ok) {
      res.status(404).json({ error: 'Job not found or access denied.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete job' });
  }
});

app.post('/api/jobs/ai-assist', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { prompt, department, location } = req.body ?? {};
    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'Please describe the role you want to generate.' });
      return;
    }
    const generated = await runJobDescriptionAgent({ prompt, department, location });
    res.json({ generated });
  } catch (error) {
    console.error('AI JD assist error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate job description via Gemini.',
    });
  }
});

// Candidates & Multi-Resume Upload + Parsing + AI Screening
app.get('/api/candidates', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const list = await getCandidatesWithMatches(dbUser.id, dbUser.role === 'admin');
    res.json({ candidates: list });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load candidates' });
  }
});

app.post(
  '/api/candidates/upload',
  requireAuth,
  upload.array('resumes', 15),
  async (req: AuthRequest, res) => {
    try {
      const dbUser = req.dbUser!;
      const files = (req.files as Express.Multer.File[]) || [];
      const jobId = req.body?.jobId ? Number(req.body.jobId) : null;

      if (files.length === 0) {
        res.status(400).json({ error: 'No resume files were uploaded.' });
        return;
      }

      let targetJob: typeof jobs.$inferSelect | null = null;
      if (jobId && Number.isInteger(jobId)) {
        const found = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
        if (found.length > 0 && (dbUser.role === 'admin' || found[0].userId === dbUser.id)) {
          targetJob = found[0];
        }
      }

      const results: Array<{
        fileName: string;
        status: 'success' | 'error';
        candidateId?: number;
        candidateName?: string;
        overallScore?: number;
        error?: string;
      }> = [];

      for (const file of files) {
        try {
          // 1. Extract text from PDF / DOCX / TXT
          const doc = await extractResumeDocument(file);
          // 2. Resume Parsing Agent (Gemini)
          const parsed = await runResumeParsingAgent(doc.rawText, doc.fileName);
          // 3. Persist candidate, resume, skills, extracted profile
          const { candidate } = await saveCandidateFromParsedResume({
            userId: dbUser.id,
            fileName: doc.fileName,
            fileType: doc.fileType,
            fileSize: doc.fileSize,
            rawText: doc.rawText,
            parsed,
          });

          let overallScore: number | undefined;

          // 4. If job selected, run Candidate Matching + Explanation + Report Pipeline
          if (targetJob) {
            const { evaluation, overallScore: score } = await runCandidateScreeningPipeline({
              job: targetJob,
              candidate: {
                fullName: parsed.fullName,
                currentTitle: parsed.currentTitle,
                yearsExperience: parsed.yearsExperience,
                highestEducation: parsed.highestEducation,
                summary: parsed.summary,
                technicalSkills: parsed.technicalSkills,
                softSkills: parsed.softSkills,
                education: parsed.education,
                workExperience: parsed.workExperience,
                projects: parsed.projects,
                certifications: parsed.certifications,
                rawResumeSnippet: doc.rawText.slice(0, 5000),
              },
            });

            await saveScreeningMatchAndReport({
              userId: dbUser.id,
              jobId: targetJob.id,
              candidateId: candidate.id,
              overallScore: score,
              evaluation,
            });

            overallScore = score;
          }

          results.push({
            fileName: file.originalname,
            status: 'success',
            candidateId: candidate.id,
            candidateName: candidate.fullName,
            overallScore,
          });
        } catch (fileErr) {
          console.error(`Resume processing failed for ${file.originalname}:`, fileErr);
          results.push({
            fileName: file.originalname,
            status: 'error',
            error: fileErr instanceof Error ? fileErr.message : 'Failed to parse resume.',
          });
        }
      }

      res.status(200).json({ results });
    } catch (error) {
      console.error('Upload batch error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Upload processing failed' });
    }
  },
);

// Screen or re-screen an existing candidate against a job
app.post('/api/candidates/screen', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const candidateId = Number(req.body?.candidateId);
    const jobId = Number(req.body?.jobId);
    if (!Number.isInteger(candidateId) || !Number.isInteger(jobId)) {
      res.status(400).json({ error: 'Valid candidateId and jobId are required.' });
      return;
    }

    const [candRow] = await db.select().from(candidates).where(eq(candidates.id, candidateId)).limit(1);
    const [jobRow] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
    if (!candRow || !jobRow) {
      res.status(404).json({ error: 'Candidate or job not found.' });
      return;
    }
    if (dbUser.role !== 'admin' && (candRow.userId !== dbUser.id || jobRow.userId !== dbUser.id)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const [profileRow] = await db
      .select()
      .from(extractedCandidateProfiles)
      .where(eq(extractedCandidateProfiles.candidateId, candidateId))
      .limit(1);
    const [resumeRow] = await db
      .select()
      .from(resumes)
      .where(eq(resumes.candidateId, candidateId))
      .limit(1);
    const allCandList = await getCandidatesWithMatches(dbUser.id, dbUser.role === 'admin');
    const fullCand = allCandList.find((c) => c.id === candidateId);

    const { evaluation, overallScore } = await runCandidateScreeningPipeline({
      job: jobRow,
      candidate: {
        fullName: candRow.fullName,
        currentTitle: candRow.currentTitle,
        yearsExperience: candRow.yearsExperience,
        highestEducation: candRow.highestEducation,
        summary: candRow.summary,
        technicalSkills:
          fullCand?.skills.filter((s) => s.category === 'technical').map((s) => s.skillName) ?? [],
        softSkills: profileRow?.softSkills ?? [],
        education: profileRow?.education ?? [],
        workExperience: profileRow?.workExperience ?? [],
        projects: profileRow?.projects ?? [],
        certifications: profileRow?.certifications ?? [],
        rawResumeSnippet: resumeRow?.rawText.slice(0, 5000) ?? candRow.summary ?? '',
      },
    });

    const saved = await saveScreeningMatchAndReport({
      userId: dbUser.id,
      jobId: jobRow.id,
      candidateId: candRow.id,
      overallScore,
      evaluation,
    });

    res.json(saved);
  } catch (error) {
    console.error('Screen candidate error:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Screening failed' });
  }
});

app.delete('/api/candidates/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const candidateId = Number(req.params.id);
    const ok = await deleteCandidateForUser(dbUser.id, dbUser.role === 'admin', candidateId);
    if (!ok) {
      res.status(404).json({ error: 'Candidate not found or access denied.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Delete failed' });
  }
});

// Pipeline Stage Update & Human Score Override
app.patch('/api/matches/:id/stage', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const matchId = Number(req.params.id);
    const { stage, note } = req.body ?? {};
    if (!PIPELINE_STAGES.includes(stage)) {
      res.status(400).json({ error: 'Invalid recruitment pipeline stage.' });
      return;
    }
    const updated = await updateMatchStage({
      userId: dbUser.id,
      isAdmin: dbUser.role === 'admin',
      matchId,
      toStage: stage,
      note,
    });
    if (!updated) {
      res.status(404).json({ error: 'Match record not found.' });
      return;
    }
    res.json({ match: updated });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Stage update failed' });
  }
});

app.patch('/api/matches/:id/override', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const matchId = Number(req.params.id);
    const { score, note } = req.body ?? {};
    if (typeof score !== 'number' || !note) {
      res.status(400).json({ error: 'Numeric score and rationale note are required.' });
      return;
    }
    const updated = await overrideMatchScore({
      userId: dbUser.id,
      isAdmin: dbUser.role === 'admin',
      matchId,
      overrideScore: score,
      note,
    });
    if (!updated) {
      res.status(404).json({ error: 'Match record not found.' });
      return;
    }
    res.json({ match: updated });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Override failed' });
  }
});

app.get('/api/matches/:id/history', requireAuth, async (req: AuthRequest, res) => {
  try {
    const matchId = Number(req.params.id);
    const history = await db
      .select()
      .from(recruitmentStages)
      .where(eq(recruitmentStages.matchId, matchId));
    res.json({ history });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to fetch history' });
  }
});

// Natural-Language Analytics & Semantic Candidate Explorer
app.post('/api/ai/explore', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const { question } = req.body ?? {};
    if (!question || typeof question !== 'string') {
      res.status(400).json({ error: 'Question is required.' });
      return;
    }
    const snapshot = await getDashboardSnapshot(dbUser.id, dbUser.role === 'admin');
    const candidatesList = await getCandidatesWithMatches(dbUser.id, dbUser.role === 'admin');
    const compactContext = {
      kpis: snapshot.kpis,
      stageCounts: snapshot.stageCounts,
      jobs: snapshot.recentJobs.map((j) => ({
        title: j.title,
        department: j.department,
        requiredSkills: j.requiredSkills,
        status: j.status,
      })),
      candidates: candidatesList.map((c) => ({
        name: c.fullName,
        title: c.currentTitle,
        yearsExperience: c.yearsExperience,
        education: c.highestEducation,
        skills: c.skills.map((s) => s.skillName),
        matches: c.matches.map((m) => ({
          jobTitle: m.jobTitle,
          score: m.humanOverrideScore ?? m.overallScore,
          stage: m.stage,
          recommendation: m.recommendation,
        })),
      })),
    };

    const insight = await runExploreAnalyticsAgent(question, compactContext);
    res.json({ insight });
  } catch (error) {
    console.error('AI explore error:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'AI analytics query failed' });
  }
});

// Sample Workspace Seeder (Explicit User Action Only)
app.post('/api/workspace/seed-sample', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const result = await seedSampleWorkspaceForUser(dbUser.id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load sample data' });
  }
});

// Admin Panel Routes (RBAC Protected)
app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const overview = await getAdminOverview();
    res.json(overview);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Admin query failed' });
  }
});

app.patch('/api/admin/users/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const targetId = Number(req.params.id);
    const { role, status } = req.body ?? {};
    const updateSet: Record<string, string> = {};
    if (role === 'admin' || role === 'recruiter') updateSet.role = role;
    if (status === 'active' || status === 'suspended') updateSet.status = status;

    const [updated] = await db
      .update(users)
      .set(updateSet)
      .where(eq(users.id, targetId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: updated });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'User update failed' });
  }
});

app.patch('/api/admin/settings', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const dbUser = req.dbUser!;
    const { key, value } = req.body ?? {};
    if (!key || typeof value !== 'object') {
      res.status(400).json({ error: 'Setting key and JSON value required.' });
      return;
    }
    const [saved] = await db
      .insert(systemSettings)
      .values({
        key,
        value,
        updatedByUserId: dbUser.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value, updatedByUserId: dbUser.id, updatedAt: new Date() },
      })
      .returning();
    res.json({ setting: saved });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to save setting' });
  }
});

// Ensure all Express errors on /api routes return structured JSON
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error('Unhandled server error:', err);
    if (res.headersSent) return;
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  },
);

// Start Vite dev middleware or serve static production build
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HireWise AI full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start HireWise AI server:', err);
    process.exit(1);
  });
}

export default app;

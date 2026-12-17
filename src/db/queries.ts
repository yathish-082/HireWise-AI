import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  activityLogs,
  candidateJobMatches,
  candidates,
  candidateSkills,
  extractedCandidateProfiles,
  jobs,
  recruiterProfiles,
  recruitmentStages,
  resumes,
  screeningReports,
  screeningResults,
  systemSettings,
  users,
  type ScoringWeights,
} from './schema.ts';
import type { ParsedResumeOutput, ScreeningEvaluationOutput } from '../lib/ai-agents.ts';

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

export async function logActivity(opts: {
  userId: number | null;
  action: string;
  entityType: string;
  entityId?: number;
  details: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await db.insert(activityLogs).values({
      userId: opts.userId,
      action: opts.action,
      entityType: opts.entityType,
      entityId: opts.entityId ?? null,
      details: opts.details,
      metadata: opts.metadata ?? null,
    });
  } catch (err) {
    console.error('Failed to record activity log:', err);
  }
}

export async function getOrCreateRecruiterProfile(userId: number) {
  try {
    const existing = await db
      .select()
      .from(recruiterProfiles)
      .where(eq(recruiterProfiles.userId, userId))
      .limit(1);
    if (existing.length > 0) return existing[0];

    const inserted = await db
      .insert(recruiterProfiles)
      .values({ userId })
      .onConflictDoNothing()
      .returning();
    if (inserted.length > 0) return inserted[0];

    const retry = await db
      .select()
      .from(recruiterProfiles)
      .where(eq(recruiterProfiles.userId, userId))
      .limit(1);
    return retry[0];
  } catch (error) {
    console.error('Profile query failed:', error);
    throw new Error('Failed to load recruiter profile.', { cause: error });
  }
}

export async function updateRecruiterProfile(
  userId: number,
  data: {
    fullName?: string;
    department?: string;
    title?: string;
    organization?: string;
    phone?: string;
    retentionDays?: number;
    preferences?: {
      theme?: 'dark' | 'light';
      emailAlerts?: boolean;
      defaultMinScore?: number;
    };
  },
) {
  try {
    if (data.fullName !== undefined) {
      await db.update(users).set({ fullName: data.fullName }).where(eq(users.id, userId));
    }

    await getOrCreateRecruiterProfile(userId);

    const updateSet: Record<string, unknown> = { updatedAt: new Date() };
    if (data.department !== undefined) updateSet.department = data.department;
    if (data.title !== undefined) updateSet.title = data.title;
    if (data.organization !== undefined) updateSet.organization = data.organization;
    if (data.phone !== undefined) updateSet.phone = data.phone;
    if (data.retentionDays !== undefined) updateSet.retentionDays = data.retentionDays;
    if (data.preferences !== undefined) updateSet.preferences = data.preferences;

    const updated = await db
      .update(recruiterProfiles)
      .set(updateSet)
      .where(eq(recruiterProfiles.userId, userId))
      .returning();

    return updated[0];
  } catch (error) {
    console.error('Update recruiter profile failed:', error);
    throw new Error('Failed to update recruiter profile.', { cause: error });
  }
}

export async function getJobsForUser(userId: number, isAdmin: boolean) {
  try {
    const jobList = isAdmin
      ? await db.select().from(jobs).orderBy(desc(jobs.createdAt))
      : await db.select().from(jobs).where(eq(jobs.userId, userId)).orderBy(desc(jobs.createdAt));

    const matchCounts = await db
      .select({
        jobId: candidateJobMatches.jobId,
        count: sql<number>`count(*)::int`,
        shortlistedCount: sql<number>`sum(case when ${candidateJobMatches.stage} in ('Shortlisted', 'Interview', 'Selected') then 1 else 0 end)::int`,
        avgScore: sql<number>`coalesce(round(avg(${candidateJobMatches.overallScore}))::int, 0)`,
      })
      .from(candidateJobMatches)
      .groupBy(candidateJobMatches.jobId);

    const countMap = new Map(matchCounts.map((m) => [m.jobId, m]));

    return jobList.map((j) => {
      const stats = countMap.get(j.id);
      return {
        ...j,
        candidateCount: stats?.count ?? 0,
        shortlistedCount: stats?.shortlistedCount ?? 0,
        avgMatchScore: stats?.avgScore ?? 0,
      };
    });
  } catch (error) {
    console.error('Failed to fetch jobs:', error);
    throw new Error('Failed to load job openings.', { cause: error });
  }
}

export async function createJobForUser(
  userId: number,
  input: {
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
    scoringWeights?: ScoringWeights;
    status?: string;
  },
) {
  try {
    const inserted = await db
      .insert(jobs)
      .values({
        userId,
        title: input.title,
        department: input.department,
        location: input.location,
        employmentType: input.employmentType || 'Full-time',
        experienceYears: input.experienceYears ?? 2,
        educationRequirement:
          input.educationRequirement || "Bachelor's degree in a relevant discipline",
        summary: input.summary,
        responsibilities: input.responsibilities ?? [],
        requiredSkills: input.requiredSkills ?? [],
        preferredSkills: input.preferredSkills ?? [],
        scoringWeights: input.scoringWeights ?? {
          requiredSkills: 40,
          preferredSkills: 15,
          experience: 25,
          education: 10,
          projects: 10,
        },
        status: input.status ?? 'open',
      })
      .returning();

    await logActivity({
      userId,
      action: 'JOB_CREATED',
      entityType: 'job',
      entityId: inserted[0].id,
      details: `Created job opening "${inserted[0].title}" in ${inserted[0].department}`,
    });

    return inserted[0];
  } catch (error) {
    console.error('Failed to create job:', error);
    throw new Error('Failed to create job opening.', { cause: error });
  }
}

export async function updateJobForUser(
  userId: number,
  isAdmin: boolean,
  jobId: number,
  patch: Partial<{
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
    status: string;
  }>,
) {
  try {
    const whereClause = isAdmin
      ? eq(jobs.id, jobId)
      : and(eq(jobs.id, jobId), eq(jobs.userId, userId));

    const updated = await db
      .update(jobs)
      .set({ ...patch, updatedAt: new Date() })
      .where(whereClause)
      .returning();

    if (updated.length === 0) return null;

    await logActivity({
      userId,
      action: 'JOB_UPDATED',
      entityType: 'job',
      entityId: jobId,
      details: `Updated job "${updated[0].title}" (status: ${updated[0].status})`,
    });

    return updated[0];
  } catch (error) {
    console.error('Failed to update job:', error);
    throw new Error('Failed to update job opening.', { cause: error });
  }
}

export async function deleteJobForUser(userId: number, isAdmin: boolean, jobId: number) {
  try {
    const whereClause = isAdmin
      ? eq(jobs.id, jobId)
      : and(eq(jobs.id, jobId), eq(jobs.userId, userId));
    const deleted = await db.delete(jobs).where(whereClause).returning();
    if (deleted.length === 0) return false;

    await logActivity({
      userId,
      action: 'JOB_DELETED',
      entityType: 'job',
      entityId: jobId,
      details: `Deleted job opening "${deleted[0].title}"`,
    });
    return true;
  } catch (error) {
    console.error('Failed to delete job:', error);
    throw new Error('Failed to delete job opening.', { cause: error });
  }
}

export async function saveCandidateFromParsedResume(opts: {
  userId: number;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt';
  fileSize: number;
  rawText: string;
  parsed: ParsedResumeOutput;
}) {
  try {
    const [candidate] = await db
      .insert(candidates)
      .values({
        userId: opts.userId,
        fullName: opts.parsed.fullName,
        email: opts.parsed.email,
        phone: opts.parsed.phone,
        location: opts.parsed.location,
        currentTitle: opts.parsed.currentTitle,
        yearsExperience: Math.max(0, opts.parsed.yearsExperience || 0),
        highestEducation: opts.parsed.highestEducation,
        summary: opts.parsed.summary,
        source: `Upload (${opts.fileType.toUpperCase()})`,
      })
      .returning();

    const [resume] = await db
      .insert(resumes)
      .values({
        candidateId: candidate.id,
        userId: opts.userId,
        fileName: opts.fileName,
        fileType: opts.fileType,
        fileSize: opts.fileSize,
        rawText: opts.rawText,
        parseStatus: 'parsed',
      })
      .returning();

    await db.insert(extractedCandidateProfiles).values({
      candidateId: candidate.id,
      resumeId: resume.id,
      education: opts.parsed.education ?? [],
      workExperience: opts.parsed.workExperience ?? [],
      projects: opts.parsed.projects ?? [],
      certifications: opts.parsed.certifications ?? [],
      softSkills: opts.parsed.softSkills ?? [],
      missingFields: opts.parsed.missingFields ?? [],
      extractionConfidence: opts.parsed.extractionConfidence ?? 88,
    });

    const skillRows: Array<{
      candidateId: number;
      skillName: string;
      category: string;
      proficiency: string;
    }> = [];

    for (const skill of opts.parsed.technicalSkills ?? []) {
      if (skill.trim()) {
        skillRows.push({
          candidateId: candidate.id,
          skillName: skill.trim(),
          category: 'technical',
          proficiency: 'verified',
        });
      }
    }
    for (const skill of opts.parsed.softSkills ?? []) {
      if (skill.trim()) {
        skillRows.push({
          candidateId: candidate.id,
          skillName: skill.trim(),
          category: 'soft',
          proficiency: 'verified',
        });
      }
    }

    if (skillRows.length > 0) {
      await db.insert(candidateSkills).values(skillRows);
    }

    await logActivity({
      userId: opts.userId,
      action: 'RESUME_PARSED',
      entityType: 'candidate',
      entityId: candidate.id,
      details: `Parsed resume "${opts.fileName}" for ${candidate.fullName}`,
    });

    return { candidate, resume };
  } catch (error) {
    console.error('Failed to persist candidate profile:', error);
    throw new Error('Failed to save candidate profile to database.', { cause: error });
  }
}

export async function saveScreeningMatchAndReport(opts: {
  userId: number;
  jobId: number;
  candidateId: number;
  overallScore: number;
  evaluation: ScreeningEvaluationOutput;
}) {
  try {
    // Check if match already exists for (jobId, candidateId)
    const existing = await db
      .select()
      .from(candidateJobMatches)
      .where(
        and(
          eq(candidateJobMatches.jobId, opts.jobId),
          eq(candidateJobMatches.candidateId, opts.candidateId),
        ),
      )
      .limit(1);

    let matchRecord;
    if (existing.length > 0) {
      const [updated] = await db
        .update(candidateJobMatches)
        .set({
          overallScore: opts.overallScore,
          requiredSkillScore: opts.evaluation.requiredSkillScore,
          preferredSkillScore: opts.evaluation.preferredSkillScore,
          experienceScore: opts.evaluation.experienceScore,
          educationScore: opts.evaluation.educationScore,
          projectScore: opts.evaluation.projectScore,
          recommendation: opts.evaluation.recommendation,
          updatedAt: new Date(),
        })
        .where(eq(candidateJobMatches.id, existing[0].id))
        .returning();
      matchRecord = updated;
    } else {
      const [inserted] = await db
        .insert(candidateJobMatches)
        .values({
          jobId: opts.jobId,
          candidateId: opts.candidateId,
          userId: opts.userId,
          overallScore: opts.overallScore,
          requiredSkillScore: opts.evaluation.requiredSkillScore,
          preferredSkillScore: opts.evaluation.preferredSkillScore,
          experienceScore: opts.evaluation.experienceScore,
          educationScore: opts.evaluation.educationScore,
          projectScore: opts.evaluation.projectScore,
          recommendation: opts.evaluation.recommendation,
          stage: 'Screening',
        })
        .returning();
      matchRecord = inserted;

      await db.insert(recruitmentStages).values({
        matchId: matchRecord.id,
        candidateId: opts.candidateId,
        jobId: opts.jobId,
        fromStage: 'Resume Processing',
        toStage: 'Screening',
        changedByUserId: opts.userId,
        note: 'Initial AI screening completed; ready for human review.',
      });
    }

    await db
      .insert(screeningResults)
      .values({
        matchId: matchRecord.id,
        matchedRequiredSkills: opts.evaluation.matchedRequiredSkills,
        missingRequiredSkills: opts.evaluation.missingRequiredSkills,
        matchedPreferredSkills: opts.evaluation.matchedPreferredSkills,
        evidenceQuotes: opts.evaluation.evidenceQuotes,
        scoreBreakdownExplanation: opts.evaluation.scoreBreakdownExplanation,
      })
      .onConflictDoUpdate({
        target: screeningResults.matchId,
        set: {
          matchedRequiredSkills: opts.evaluation.matchedRequiredSkills,
          missingRequiredSkills: opts.evaluation.missingRequiredSkills,
          matchedPreferredSkills: opts.evaluation.matchedPreferredSkills,
          evidenceQuotes: opts.evaluation.evidenceQuotes,
          scoreBreakdownExplanation: opts.evaluation.scoreBreakdownExplanation,
        },
      });

    const [report] = await db
      .insert(screeningReports)
      .values({
        matchId: matchRecord.id,
        candidateId: opts.candidateId,
        jobId: opts.jobId,
        userId: opts.userId,
        extractedFacts: opts.evaluation.extractedFacts,
        aiInterpretations: opts.evaluation.aiInterpretations,
        strengths: opts.evaluation.strengths,
        potentialGaps: opts.evaluation.potentialGaps,
        interviewQuestions: opts.evaluation.interviewQuestions,
        executiveSummary: opts.evaluation.executiveSummary,
      })
      .returning();

    await logActivity({
      userId: opts.userId,
      action: 'CANDIDATE_SCREENED',
      entityType: 'match',
      entityId: matchRecord.id,
      details: `Screened candidate #${opts.candidateId} against job #${opts.jobId} (Score: ${opts.overallScore}%)`,
    });

    return { match: matchRecord, report };
  } catch (error) {
    console.error('Failed to save screening match:', error);
    throw new Error('Failed to save screening evaluation.', { cause: error });
  }
}

export async function getCandidatesWithMatches(userId: number, isAdmin: boolean) {
  try {
    const candidateRows = isAdmin
      ? await db.select().from(candidates).orderBy(desc(candidates.createdAt))
      : await db
          .select()
          .from(candidates)
          .where(eq(candidates.userId, userId))
          .orderBy(desc(candidates.createdAt));

    if (candidateRows.length === 0) return [];

    const candidateIds = candidateRows.map((c) => c.id);

    const [profiles, skills, resumeRows, matches, results, reports] = await Promise.all([
      db
        .select()
        .from(extractedCandidateProfiles)
        .where(inArray(extractedCandidateProfiles.candidateId, candidateIds)),
      db.select().from(candidateSkills).where(inArray(candidateSkills.candidateId, candidateIds)),
      db.select().from(resumes).where(inArray(resumes.candidateId, candidateIds)),
      db
        .select()
        .from(candidateJobMatches)
        .where(inArray(candidateJobMatches.candidateId, candidateIds))
        .orderBy(desc(candidateJobMatches.overallScore)),
      db.select().from(screeningResults),
      db.select().from(screeningReports).orderBy(desc(screeningReports.generatedAt)),
    ]);

    const jobRows = await db.select().from(jobs);
    const jobMap = new Map(jobRows.map((j) => [j.id, j]));
    const profileMap = new Map(profiles.map((p) => [p.candidateId, p]));
    const resultMap = new Map(results.map((r) => [r.matchId, r]));

    const reportByMatch = new Map<number, (typeof reports)[number]>();
    for (const r of reports) {
      if (!reportByMatch.has(r.matchId)) reportByMatch.set(r.matchId, r);
    }

    return candidateRows.map((c) => {
      const cSkills = skills.filter((s) => s.candidateId === c.id);
      const cResumes = resumeRows.filter((r) => r.candidateId === c.id);
      const cMatches = matches
        .filter((m) => m.candidateId === c.id)
        .map((m) => {
          const job = jobMap.get(m.jobId);
          return {
            ...m,
            jobTitle: job?.title ?? 'Unknown Role',
            jobDepartment: job?.department ?? '',
            screeningResult: resultMap.get(m.id) ?? null,
            report: reportByMatch.get(m.id) ?? null,
          };
        });

      return {
        ...c,
        extractedProfile: profileMap.get(c.id) ?? null,
        skills: cSkills,
        resumes: cResumes.map((r) => ({
          id: r.id,
          fileName: r.fileName,
          fileType: r.fileType,
          fileSize: r.fileSize,
          parseStatus: r.parseStatus,
          uploadedAt: r.uploadedAt,
          rawTextPreview: r.rawText.slice(0, 1200),
          rawText: r.rawText,
        })),
        matches: cMatches,
        topScore: cMatches[0]?.humanOverrideScore ?? cMatches[0]?.overallScore ?? 0,
      };
    });
  } catch (error) {
    console.error('Failed to fetch candidates:', error);
    throw new Error('Failed to load candidates.', { cause: error });
  }
}

export async function updateMatchStage(opts: {
  userId: number;
  isAdmin: boolean;
  matchId: number;
  toStage: string;
  note?: string;
}) {
  try {
    const existing = await db
      .select()
      .from(candidateJobMatches)
      .where(eq(candidateJobMatches.id, opts.matchId))
      .limit(1);

    if (existing.length === 0) return null;
    if (!opts.isAdmin && existing[0].userId !== opts.userId) return null;

    const fromStage = existing[0].stage;
    const [updated] = await db
      .update(candidateJobMatches)
      .set({ stage: opts.toStage, updatedAt: new Date() })
      .where(eq(candidateJobMatches.id, opts.matchId))
      .returning();

    await db.insert(recruitmentStages).values({
      matchId: opts.matchId,
      candidateId: existing[0].candidateId,
      jobId: existing[0].jobId,
      fromStage,
      toStage: opts.toStage,
      changedByUserId: opts.userId,
      note: opts.note ?? `Moved from ${fromStage} to ${opts.toStage} by human reviewer.`,
    });

    await logActivity({
      userId: opts.userId,
      action: 'STAGE_UPDATED',
      entityType: 'match',
      entityId: opts.matchId,
      details: `Moved candidate #${existing[0].candidateId} from ${fromStage} to ${opts.toStage}`,
    });

    return updated;
  } catch (error) {
    console.error('Failed to update pipeline stage:', error);
    throw new Error('Failed to update recruitment stage.', { cause: error });
  }
}

export async function overrideMatchScore(opts: {
  userId: number;
  isAdmin: boolean;
  matchId: number;
  overrideScore: number;
  note: string;
}) {
  try {
    const existing = await db
      .select()
      .from(candidateJobMatches)
      .where(eq(candidateJobMatches.id, opts.matchId))
      .limit(1);
    if (existing.length === 0) return null;
    if (!opts.isAdmin && existing[0].userId !== opts.userId) return null;

    const [updated] = await db
      .update(candidateJobMatches)
      .set({
        humanOverrideScore: Math.max(0, Math.min(100, Math.round(opts.overrideScore))),
        humanOverrideNote: opts.note,
        updatedAt: new Date(),
      })
      .where(eq(candidateJobMatches.id, opts.matchId))
      .returning();

    await logActivity({
      userId: opts.userId,
      action: 'HUMAN_SCORE_OVERRIDE',
      entityType: 'match',
      entityId: opts.matchId,
      details: `Overrode AI score (${existing[0].overallScore}%) to ${updated.humanOverrideScore}%: ${opts.note}`,
    });

    return updated;
  } catch (error) {
    console.error('Failed to save human override:', error);
    throw new Error('Failed to save score override.', { cause: error });
  }
}

export async function getDashboardSnapshot(userId: number, isAdmin: boolean) {
  try {
    const [jobList, candidateList, logs] = await Promise.all([
      getJobsForUser(userId, isAdmin),
      getCandidatesWithMatches(userId, isAdmin),
      isAdmin
        ? db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(15)
        : db
            .select()
            .from(activityLogs)
            .where(eq(activityLogs.userId, userId))
            .orderBy(desc(activityLogs.createdAt))
            .limit(15),
    ]);

    const allMatches = candidateList.flatMap((c) =>
      c.matches.map((m) => ({
        ...m,
        candidateName: c.fullName,
        candidateTitle: c.currentTitle,
        candidateYears: c.yearsExperience,
        candidateSkills: c.skills.map((s) => s.skillName),
      })),
    );

    const openJobs = jobList.filter((j) => j.status === 'open').length;
    const totalCandidates = candidateList.length;
    const resumesProcessed = candidateList.reduce((acc, c) => acc + c.resumes.length, 0);
    const awaitingReview = allMatches.filter((m) =>
      ['New Applications', 'Resume Processing', 'Screening', 'Under Review'].includes(m.stage),
    ).length;
    const shortlistedCount = allMatches.filter((m) =>
      ['Shortlisted', 'Interview', 'Selected'].includes(m.stage),
    ).length;

    const stageCounts = PIPELINE_STAGES.map((stage) => ({
      stage,
      count: allMatches.filter((m) => m.stage === stage).length,
    }));

    // Skill demand vs supply breakdown
    const skillFreq = new Map<string, number>();
    for (const c of candidateList) {
      for (const s of c.skills) {
        if (s.category === 'technical') {
          skillFreq.set(s.skillName, (skillFreq.get(s.skillName) ?? 0) + 1);
        }
      }
    }
    const topSkills = Array.from(skillFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([skill, count]) => ({ skill, count }));

    // Score distribution buckets
    const scoreBuckets = [
      { range: '90–100%', count: allMatches.filter((m) => m.overallScore >= 90).length },
      { range: '75–89%', count: allMatches.filter((m) => m.overallScore >= 75 && m.overallScore < 90).length },
      { range: '60–74%', count: allMatches.filter((m) => m.overallScore >= 60 && m.overallScore < 75).length },
      { range: '<60%', count: allMatches.filter((m) => m.overallScore < 60).length },
    ];

    const topMatches = [...allMatches]
      .sort(
        (a, b) =>
          (b.humanOverrideScore ?? b.overallScore) - (a.humanOverrideScore ?? a.overallScore),
      )
      .slice(0, 5);

    const avgMatchScore =
      allMatches.length > 0
        ? Math.round(allMatches.reduce((acc, m) => acc + m.overallScore, 0) / allMatches.length)
        : 0;

    return {
      kpis: {
        totalCandidates,
        activeJobs: openJobs,
        totalJobs: jobList.length,
        resumesProcessed,
        awaitingReview,
        shortlistedCount,
        avgMatchScore,
      },
      stageCounts,
      topSkills,
      scoreBuckets,
      recentJobs: jobList.slice(0, 4),
      topMatches,
      recentActivities: logs,
    };
  } catch (error) {
    console.error('Failed to build dashboard snapshot:', error);
    throw new Error('Failed to load recruitment dashboard.', { cause: error });
  }
}

export async function getAdminOverview() {
  try {
    const [allUsers, allLogs, allJobs, allCandidates, allMatches, settings] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(40),
      db.select({ count: sql<number>`count(*)::int` }).from(jobs),
      db.select({ count: sql<number>`count(*)::int` }).from(candidates),
      db.select({ count: sql<number>`count(*)::int` }).from(candidateJobMatches),
      db.select().from(systemSettings),
    ]);

    return {
      users: allUsers,
      logs: allLogs,
      totals: {
        users: allUsers.length,
        jobs: allJobs[0]?.count ?? 0,
        candidates: allCandidates[0]?.count ?? 0,
        screenings: allMatches[0]?.count ?? 0,
      },
      settings,
    };
  } catch (error) {
    console.error('Admin overview failed:', error);
    throw new Error('Failed to load admin overview.', { cause: error });
  }
}

export async function deleteCandidateForUser(
  userId: number,
  isAdmin: boolean,
  candidateId: number,
) {
  try {
    const whereClause = isAdmin
      ? eq(candidates.id, candidateId)
      : and(eq(candidates.id, candidateId), eq(candidates.userId, userId));
    const deleted = await db.delete(candidates).where(whereClause).returning();
    if (deleted.length === 0) return false;

    await logActivity({
      userId,
      action: 'CANDIDATE_DELETED',
      entityType: 'candidate',
      entityId: candidateId,
      details: `Removed candidate "${deleted[0].fullName}" and associated resume data (privacy policy)`,
    });
    return true;
  } catch (error) {
    console.error('Failed to delete candidate:', error);
    throw new Error('Failed to delete candidate record.', { cause: error });
  }
}

export async function seedSampleWorkspaceForUser(userId: number) {
  try {
    const sampleJobs = [
      {
        title: 'Senior Full-Stack AI Engineer',
        department: 'AI Platform Engineering',
        location: 'Singapore / Hybrid',
        employmentType: 'Full-time',
        experienceYears: 4,
        educationRequirement: "Bachelor's or Master's in Computer Science or Software Engineering",
        summary:
          'Architect production-grade generative AI workflows, TypeScript full-stack services, and low-latency vector retrieval systems.',
        responsibilities: [
          'Design multi-agent LLM orchestration pipelines with structured JSON validation',
          'Build responsive React + TypeScript dashboards and Node.js / Python REST APIs',
          'Maintain PostgreSQL schemas, query performance, and strict RBAC security',
        ],
        requiredSkills: ['TypeScript', 'React', 'PostgreSQL', 'Node.js', 'LLM Orchestration', 'REST APIs'],
        preferredSkills: ['Docker', 'Google Cloud', 'Three.js', 'Vector Search'],
      },
      {
        title: 'Applied NLP & Data Scientist',
        department: 'Machine Learning',
        location: 'Remote',
        employmentType: 'Full-time',
        experienceYears: 3,
        educationRequirement: "Master's in Machine Learning, Statistics, or Computer Science",
        summary:
          'Develop explainable semantic matching models, fairness evaluation harnesses, and document extraction pipelines.',
        responsibilities: [
          'Evaluate semantic similarity and structured extraction accuracy across diverse resume formats',
          'Partner with product teams to eliminate proxy bias and surface transparent evidence',
        ],
        requiredSkills: ['Python', 'NLP', 'Embeddings', 'SQL', 'Evaluation Metrics'],
        preferredSkills: ['PyTorch', 'LangGraph', 'FastAPI', 'Vertex AI'],
      },
    ];

    const createdJobs = [];
    for (const j of sampleJobs) {
      const created = await createJobForUser(userId, j);
      createdJobs.push(created);
    }

    const sampleCandidates = [
      {
        parsed: {
          fullName: 'Aarav Mehta',
          email: 'aarav.mehta.sample@example.com',
          phone: '+65 9120 4418',
          location: 'Singapore',
          currentTitle: 'Staff Software Engineer',
          yearsExperience: 6,
          highestEducation: 'M.S. Computer Science, NUS',
          summary:
            'Full-stack engineer with 6 years building TypeScript/React SaaS platforms, PostgreSQL data layers, and Gemini-powered document workflows.',
          technicalSkills: ['TypeScript', 'React', 'PostgreSQL', 'Node.js', 'LLM Orchestration', 'REST APIs', 'Docker', 'Google Cloud'],
          softSkills: ['Technical Leadership', 'Cross-functional Communication', 'Mentorship'],
          certifications: ['Google Cloud Professional Cloud Architect'],
          education: [
            { degree: 'M.S. Computer Science', institution: 'National University of Singapore', year: '2020', field: 'Distributed Systems & AI' },
          ],
          workExperience: [
            {
              role: 'Staff Software Engineer',
              company: 'Veloce Cloud Systems',
              duration: '2022–Present',
              highlights: [
                'Architected multi-stage LLM document extraction pipeline handling 45,000+ monthly documents.',
                'Led PostgreSQL schema partitioning and cut p95 API latency by 48%.',
              ],
            },
            {
              role: 'Senior Frontend & API Engineer',
              company: 'FinStack Asia',
              duration: '2020–2022',
              highlights: [
                'Built enterprise analytics dashboard in React, TypeScript, and Recharts.',
              ],
            },
          ],
          projects: [
            {
              name: 'Explainable Semantic Matcher',
              description: 'Open-source evaluation framework matching structured JSON profiles with deterministic audit trails.',
              technologies: ['TypeScript', 'PostgreSQL', 'Embeddings'],
            },
          ],
          missingFields: [],
          extractionConfidence: 96,
        } satisfies ParsedResumeOutput,
        rawText:
          'AARAV MEHTA — Staff Software Engineer (Singapore). 6 years experience in TypeScript, React, PostgreSQL, Node.js, LLM Orchestration, REST APIs, Docker, Google Cloud. M.S. Computer Science, NUS (2020). Staff Software Engineer at Veloce Cloud Systems (2022-Present): Architected multi-stage LLM document extraction pipeline handling 45,000+ monthly documents.',
        eval: {
          requiredSkillScore: 95,
          preferredSkillScore: 88,
          experienceScore: 94,
          educationScore: 96,
          projectScore: 92,
          matchedRequiredSkills: ['TypeScript', 'React', 'PostgreSQL', 'Node.js', 'LLM Orchestration', 'REST APIs'],
          missingRequiredSkills: [],
          matchedPreferredSkills: ['Docker', 'Google Cloud'],
          evidenceQuotes: [
            {
              criterion: 'LLM Orchestration & Scale',
              quote: 'Architected multi-stage LLM document extraction pipeline handling 45,000+ monthly documents.',
              source: 'Work Experience — Veloce Cloud Systems',
            },
            {
              criterion: 'Database Performance',
              quote: 'Led PostgreSQL schema partitioning and cut p95 API latency by 48%.',
              source: 'Work Experience — Veloce Cloud Systems',
            },
          ],
          scoreBreakdownExplanation:
            'Candidate satisfies 100% of required core stack skills with 6 years of progressive full-stack and AI orchestration experience exceeding the 4-year threshold.',
          recommendation: 'Strong Match',
          extractedFacts: [
            '6 years of software engineering experience',
            'M.S. in Computer Science from National University of Singapore (2020)',
            'Built production document extraction pipeline processing 45,000+ docs/month',
          ],
          aiInterpretations: [
            'Strong architectural maturity in both PostgreSQL optimization and LLM workflow design.',
            'Directly transferable experience for leading HireWise AI platform services.',
          ],
          strengths: [
            'Complete coverage of all 6 required engineering skills',
            'Demonstrated production scale with PostgreSQL and LLM pipelines',
            'Cloud Architect certification aligns with GCP deployment',
          ],
          potentialGaps: [
            'No explicit Three.js or WebGL experience cited in resume',
          ],
          interviewQuestions: [
            {
              category: 'System Design',
              question: 'How did you validate structured JSON outputs and handle schema drift across your 45k/month LLM pipeline?',
              rationale: 'Probes practical reliability engineering on production AI workflows.',
            },
            {
              category: 'Database Architecture',
              question: 'Walk through the PostgreSQL partitioning strategy that yielded the 48% p95 latency reduction.',
              rationale: 'Validates deep RDBMS tuning claimed in work history.',
            },
          ],
          executiveSummary:
            'Aarav Mehta is a standout match (94%) for Senior Full-Stack AI Engineer, demonstrating verified production depth across TypeScript, PostgreSQL, and LLM pipelines.',
        } satisfies ScreeningEvaluationOutput,
        overallScore: 94,
        stage: 'Shortlisted',
      },
      {
        parsed: {
          fullName: 'Elena Rostova',
          email: 'elena.rostova.sample@example.com',
          phone: null,
          location: 'Berlin',
          currentTitle: 'Full-Stack Product Engineer',
          yearsExperience: 4,
          highestEducation: 'B.S. Software Systems, TU Berlin',
          summary:
            'Product-focused TypeScript and React engineer building interactive 3D data visualizations and GraphQL/REST backends.',
          technicalSkills: ['TypeScript', 'React', 'Three.js', 'Node.js', 'REST APIs', 'SQL'],
          softSkills: ['Product Sense', 'Rapid Prototyping'],
          certifications: [],
          education: [
            { degree: 'B.S. Software Systems', institution: 'TU Berlin', year: '2022', field: 'Computer Science' },
          ],
          workExperience: [
            {
              role: 'Full-Stack Product Engineer',
              company: 'MetricFlow GmbH',
              duration: '2022–Present',
              highlights: [
                'Developed real-time WebGL telemetry canvas and React SaaS workspace.',
                'Maintained Node.js APIs backed by relational SQL data stores.',
              ],
            },
          ],
          projects: [
            {
              name: 'Neural Mesh Visualizer',
              description: 'Interactive 3D neural network topology explorer built with Three.js and React.',
              technologies: ['Three.js', 'React', 'TypeScript'],
            },
          ],
          missingFields: ['phone', 'certifications'],
          extractionConfidence: 91,
        } satisfies ParsedResumeOutput,
        rawText:
          'ELENA ROSTOVA — Full-Stack Product Engineer (Berlin). 4 years experience in TypeScript, React, Three.js, Node.js, REST APIs, SQL. B.S. Software Systems, TU Berlin (2022). Developed real-time WebGL telemetry canvas and React SaaS workspace at MetricFlow GmbH.',
        eval: {
          requiredSkillScore: 76,
          preferredSkillScore: 72,
          experienceScore: 82,
          educationScore: 85,
          projectScore: 88,
          matchedRequiredSkills: ['TypeScript', 'React', 'Node.js', 'REST APIs'],
          missingRequiredSkills: ['PostgreSQL', 'LLM Orchestration'],
          matchedPreferredSkills: ['Three.js'],
          evidenceQuotes: [
            {
              criterion: 'Frontend & 3D Engineering',
              quote: 'Developed real-time WebGL telemetry canvas and React SaaS workspace.',
              source: 'Work Experience — MetricFlow GmbH',
            },
          ],
          scoreBreakdownExplanation:
            'Strong frontend, TypeScript, and Three.js visualization strengths; missing explicit production LLM orchestration and PostgreSQL optimization examples.',
          recommendation: 'Good Match',
          extractedFacts: [
            '4 years of full-stack product engineering experience',
            'B.S. in Software Systems from TU Berlin (2022)',
            'Built Three.js WebGL telemetry and visualization tools',
          ],
          aiInterpretations: [
            'High value for interactive SaaS UX and 3D spatial interfaces; would need onboarding on LLM evaluation pipelines.',
          ],
          strengths: [
            'Strong TypeScript, React, and Three.js portfolio',
            'Meets 4-year experience requirement',
          ],
          potentialGaps: [
            'No documented LLM orchestration or prompt-guardrail experience',
            'General SQL listed rather than PostgreSQL specifically',
          ],
          interviewQuestions: [
            {
              category: 'Architecture',
              question: 'How would you design retry, validation, and fallback handling when integrating an external LLM API into a SaaS workflow?',
              rationale: 'Assesses readiness for AI pipeline reliability gaps.',
            },
          ],
          executiveSummary:
            'Elena Rostova scores 79% with strong React, TypeScript, and Three.js product depth, balanced by limited documented LLM orchestration experience.',
        } satisfies ScreeningEvaluationOutput,
        overallScore: 79,
        stage: 'Under Review',
      },
      {
        parsed: {
          fullName: 'Marcus Chen',
          email: 'marcus.chen.sample@example.com',
          phone: '+1 415 555 0192',
          location: 'San Francisco',
          currentTitle: 'NLP Research Engineer',
          yearsExperience: 3,
          highestEducation: 'M.S. Machine Learning, UC Berkeley',
          summary:
            'Applied NLP engineer specializing in document parsing, semantic embeddings, and bias auditing for enterprise text pipelines.',
          technicalSkills: ['Python', 'NLP', 'Embeddings', 'SQL', 'PyTorch', 'FastAPI', 'LangGraph'],
          softSkills: ['Research Rigor', 'Technical Writing'],
          certifications: [],
          education: [
            { degree: 'M.S. Machine Learning', institution: 'UC Berkeley', year: '2023', field: 'Natural Language Processing' },
          ],
          workExperience: [
            {
              role: 'NLP Research Engineer',
              company: 'Lexicon Labs',
              duration: '2023–Present',
              highlights: [
                'Built multi-agent LangGraph extraction graphs using FastAPI and semantic embeddings.',
                'Authored fairness & counterfactual evaluation suite reducing proxy feature correlation by 62%.',
              ],
            },
          ],
          projects: [
            {
              name: 'DocuGraph Parser',
              description: 'PDF/DOCX layout-aware semantic chunker with citation grounding.',
              technologies: ['Python', 'FastAPI', 'Embeddings'],
            },
          ],
          missingFields: ['certifications'],
          extractionConfidence: 95,
        } satisfies ParsedResumeOutput,
        rawText:
          'MARCUS CHEN — NLP Research Engineer. 3 years experience in Python, NLP, Embeddings, SQL, PyTorch, FastAPI, LangGraph. M.S. Machine Learning, UC Berkeley (2023). Built multi-agent LangGraph extraction graphs and fairness evaluation suites at Lexicon Labs.',
        eval: {
          requiredSkillScore: 92,
          preferredSkillScore: 94,
          experienceScore: 86,
          educationScore: 96,
          projectScore: 94,
          matchedRequiredSkills: ['Python', 'NLP', 'Embeddings', 'SQL'],
          missingRequiredSkills: ['Evaluation Metrics'],
          matchedPreferredSkills: ['PyTorch', 'LangGraph', 'FastAPI'],
          evidenceQuotes: [
            {
              criterion: 'LangGraph & Fairness',
              quote: 'Built multi-agent LangGraph extraction graphs using FastAPI and semantic embeddings.',
              source: 'Work Experience — Lexicon Labs',
            },
          ],
          scoreBreakdownExplanation:
            'Exceptional alignment with Applied NLP & Data Scientist role including LangGraph, FastAPI, and fairness evaluation.',
          recommendation: 'Strong Match',
          extractedFacts: [
            'M.S. Machine Learning from UC Berkeley (2023)',
            'Production experience with LangGraph, FastAPI, Python, and Embeddings',
          ],
          aiInterpretations: [
            'Strong match for explainable screening and bias auditing initiatives.',
          ],
          strengths: [
            'Direct experience in fairness & counterfactual evaluation',
            'Strong academic and applied NLP foundation',
          ],
          potentialGaps: [
            'Vertex AI deployment experience not explicitly noted',
          ],
          interviewQuestions: [
            {
              category: 'Responsible AI',
              question: 'Describe how you measured and mitigated proxy feature correlation in your fairness evaluation suite.',
              rationale: 'Validates hands-on responsible AI engineering.',
            },
          ],
          executiveSummary:
            'Marcus Chen is a strong match (91%) for Applied NLP & Data Scientist with direct LangGraph, embeddings, and fairness testing experience.',
        } satisfies ScreeningEvaluationOutput,
        overallScore: 91,
        stage: 'Interview',
      },
    ];

    for (let i = 0; i < sampleCandidates.length; i++) {
      const sc = sampleCandidates[i];
      const { candidate } = await saveCandidateFromParsedResume({
        userId,
        fileName: `${sc.parsed.fullName.toLowerCase().replace(/\s+/g, '_')}_resume.pdf`,
        fileType: 'pdf',
        fileSize: 184320,
        rawText: sc.rawText,
        parsed: sc.parsed,
      });

      // Match candidate 0 & 1 to Job 0, candidate 2 to Job 1
      const targetJob = i < 2 ? createdJobs[0] : createdJobs[1];
      const { match } = await saveScreeningMatchAndReport({
        userId,
        jobId: targetJob.id,
        candidateId: candidate.id,
        overallScore: sc.overallScore,
        evaluation: sc.eval,
      });

      if (sc.stage !== 'Screening') {
        await updateMatchStage({
          userId,
          isAdmin: false,
          matchId: match.id,
          toStage: sc.stage,
          note: 'Sample workflow stage initialized for evaluation.',
        });
      }
    }

    await logActivity({
      userId,
      action: 'SAMPLE_WORKSPACE_LOADED',
      entityType: 'workspace',
      details: 'Loaded clearly labeled sample recruitment workspace (2 jobs, 3 candidates)',
    });

    return { jobsCreated: createdJobs.length, candidatesCreated: sampleCandidates.length };
  } catch (error) {
    console.error('Failed to seed sample workspace:', error);
    throw new Error('Failed to load sample workspace.', { cause: error });
  }
}

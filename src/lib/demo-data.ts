import type {
  AdminOverviewData,
  CandidateProfile,
  DashboardSnapshot,
  JobOpening,
} from '../types/hirewise.ts';

export const DEMO_JOBS: JobOpening[] = [
  {
    id: 101,
    userId: 1,
    title: 'Senior Full-Stack AI Engineer',
    department: 'AI Platform',
    location: 'Singapore / Hybrid',
    employmentType: 'Full-time',
    experienceYears: 4,
    educationRequirement: "Bachelor's or Master's in Computer Science",
    summary:
      'Build production generative AI orchestration workflows, TypeScript full-stack services, and explainable talent evaluation APIs.',
    responsibilities: [
      'Architect multi-agent LLM screening workflows with strict JSON schema validation',
      'Develop high-craft React, TypeScript, and Three.js interactive SaaS modules',
      'Optimize PostgreSQL queries, indexing, and role-based access policies',
    ],
    requiredSkills: ['TypeScript', 'React', 'PostgreSQL', 'Node.js', 'LLM Orchestration', 'REST APIs'],
    preferredSkills: ['Three.js', 'Docker', 'Google Cloud', 'Vector Search'],
    scoringWeights: {
      requiredSkills: 40,
      preferredSkills: 15,
      experience: 25,
      education: 10,
      projects: 10,
    },
    status: 'open',
    createdAt: '2026-12-10T08:00:00Z',
    candidateCount: 3,
    shortlistedCount: 2,
    avgMatchScore: 86,
  },
  {
    id: 102,
    userId: 1,
    title: 'Applied NLP & ML Engineer',
    department: 'Machine Learning',
    location: 'Remote',
    employmentType: 'Full-time',
    experienceYears: 3,
    educationRequirement: "Master's in Machine Learning or Computer Science",
    summary:
      'Design semantic similarity scoring pipelines, document layout parsers, and fairness evaluation harnesses.',
    responsibilities: [
      'Evaluate structured information extraction accuracy across PDF and DOCX resumes',
      'Implement counterfactual bias checks and evidence citation grounding',
    ],
    requiredSkills: ['Python', 'NLP', 'Embeddings', 'SQL', 'Evaluation Metrics'],
    preferredSkills: ['PyTorch', 'LangGraph', 'FastAPI', 'Vertex AI'],
    scoringWeights: {
      requiredSkills: 40,
      preferredSkills: 15,
      experience: 25,
      education: 10,
      projects: 10,
    },
    status: 'open',
    createdAt: '2026-12-12T10:30:00Z',
    candidateCount: 1,
    shortlistedCount: 1,
    avgMatchScore: 91,
  },
];

export const DEMO_CANDIDATES: CandidateProfile[] = [
  {
    id: 201,
    fullName: 'Aarav Mehta',
    email: 'aarav.mehta.demo@example.com',
    phone: '+65 9120 4418',
    location: 'Singapore',
    currentTitle: 'Staff Software Engineer',
    yearsExperience: 6,
    highestEducation: 'M.S. Computer Science, NUS',
    summary:
      'Full-stack engineer with 6 years building TypeScript/React platforms, PostgreSQL data stores, and Gemini document workflows.',
    source: 'Demo Workspace (PDF)',
    createdAt: '2026-12-14T09:15:00Z',
    extractedProfile: {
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
          role: 'Senior Product Engineer',
          company: 'FinStack Asia',
          duration: '2020–2022',
          highlights: ['Built enterprise analytics dashboards in React and TypeScript.'],
        },
      ],
      projects: [
        {
          name: 'Explainable Semantic Matcher',
          description: 'Evaluation framework matching structured JSON profiles with audit trails.',
          technologies: ['TypeScript', 'PostgreSQL', 'Embeddings'],
        },
      ],
      certifications: ['Google Cloud Professional Cloud Architect'],
      softSkills: ['Technical Leadership', 'Cross-functional Communication', 'Mentorship'],
      missingFields: [],
      extractionConfidence: 96,
    },
    skills: [
      { id: 1, skillName: 'TypeScript', category: 'technical', proficiency: 'verified' },
      { id: 2, skillName: 'React', category: 'technical', proficiency: 'verified' },
      { id: 3, skillName: 'PostgreSQL', category: 'technical', proficiency: 'verified' },
      { id: 4, skillName: 'Node.js', category: 'technical', proficiency: 'verified' },
      { id: 5, skillName: 'LLM Orchestration', category: 'technical', proficiency: 'verified' },
      { id: 6, skillName: 'REST APIs', category: 'technical', proficiency: 'verified' },
      { id: 7, skillName: 'Docker', category: 'technical', proficiency: 'verified' },
      { id: 8, skillName: 'Google Cloud', category: 'technical', proficiency: 'verified' },
    ],
    resumes: [
      {
        id: 301,
        fileName: 'aarav_mehta_cv.pdf',
        fileType: 'pdf',
        fileSize: 194500,
        parseStatus: 'parsed',
        uploadedAt: '2026-12-14T09:15:00Z',
        rawTextPreview:
          'AARAV MEHTA — Staff Software Engineer (Singapore). 6 years experience across TypeScript, React, PostgreSQL, Node.js, LLM Orchestration, REST APIs, Docker, Google Cloud...',
        rawText:
          'AARAV MEHTA\nStaff Software Engineer · Singapore\n\nSUMMARY\n6 years building TypeScript/React platforms, PostgreSQL data stores, and LLM document workflows.\n\nEXPERIENCE\nStaff Software Engineer — Veloce Cloud Systems (2022–Present)\n• Architected multi-stage LLM document extraction pipeline handling 45,000+ monthly documents.\n• Led PostgreSQL schema partitioning and cut p95 API latency by 48%.\n\nEDUCATION\nM.S. Computer Science, National University of Singapore (2020)',
      },
    ],
    matches: [
      {
        id: 401,
        jobId: 101,
        candidateId: 201,
        overallScore: 94,
        requiredSkillScore: 96,
        preferredSkillScore: 88,
        experienceScore: 94,
        educationScore: 96,
        projectScore: 92,
        recommendation: 'Strong Match',
        stage: 'Shortlisted',
        humanOverrideScore: null,
        humanOverrideNote: null,
        jobTitle: 'Senior Full-Stack AI Engineer',
        jobDepartment: 'AI Platform',
        screeningResult: {
          id: 501,
          matchId: 401,
          matchedRequiredSkills: ['TypeScript', 'React', 'PostgreSQL', 'Node.js', 'LLM Orchestration', 'REST APIs'],
          missingRequiredSkills: [],
          matchedPreferredSkills: ['Docker', 'Google Cloud'],
          evidenceQuotes: [
            {
              criterion: 'LLM Orchestration',
              quote: 'Architected multi-stage LLM document extraction pipeline handling 45,000+ monthly documents.',
              source: 'Veloce Cloud Systems',
            },
            {
              criterion: 'PostgreSQL Depth',
              quote: 'Led PostgreSQL schema partitioning and cut p95 API latency by 48%.',
              source: 'Veloce Cloud Systems',
            },
          ],
          scoreBreakdownExplanation:
            'Candidate meets 6/6 required skills and exceeds the 4-year experience requirement with verified production LLM and PostgreSQL ownership.',
          biasAuditNote:
            'Evaluated strictly on job-related skills, experience, education, and project evidence.',
        },
        report: {
          id: 601,
          matchId: 401,
          extractedFacts: [
            '6 years of full-stack engineering experience',
            'M.S. in Computer Science, NUS (2020)',
            'Operated 45,000+ doc/month LLM extraction pipeline',
          ],
          aiInterpretations: [
            'Strong architectural readiness for end-to-end AI SaaS delivery.',
          ],
          strengths: [
            '100% required stack coverage',
            'Measurable PostgreSQL latency optimization (-48% p95)',
          ],
          potentialGaps: ['No explicit Three.js project noted on resume'],
          interviewQuestions: [
            {
              category: 'AI Reliability',
              question: 'How did you enforce deterministic JSON validation across your 45k/month LLM pipeline?',
              rationale: 'Verifies production fault tolerance and retry design.',
            },
            {
              category: 'Database Tuning',
              question: 'What partitioning key and indexing strategy drove the 48% PostgreSQL latency drop?',
              rationale: 'Deep-dives into database engineering claims.',
            },
          ],
          executiveSummary:
            'Aarav Mehta scores 94% with full coverage of core full-stack and AI orchestration requirements.',
          generatedAt: '2026-12-14T09:16:00Z',
        },
      },
    ],
    topScore: 94,
  },
  {
    id: 202,
    fullName: 'Elena Rostova',
    email: 'elena.rostova.demo@example.com',
    phone: null,
    location: 'Berlin',
    currentTitle: 'Full-Stack Product Engineer',
    yearsExperience: 4,
    highestEducation: 'B.S. Software Systems, TU Berlin',
    summary:
      'Product-oriented TypeScript & React engineer specializing in Three.js telemetry canvases and Node.js APIs.',
    source: 'Demo Workspace (DOCX)',
    createdAt: '2026-12-14T11:20:00Z',
    extractedProfile: {
      education: [
        { degree: 'B.S. Software Systems', institution: 'TU Berlin', year: '2022', field: 'Computer Science' },
      ],
      workExperience: [
        {
          role: 'Full-Stack Product Engineer',
          company: 'MetricFlow GmbH',
          duration: '2022–Present',
          highlights: [
            'Built WebGL neural telemetry visualization with Three.js and React.',
            'Designed REST endpoints backed by relational SQL databases.',
          ],
        },
      ],
      projects: [
        {
          name: 'Neural Mesh Visualizer',
          description: 'Interactive 3D topology explorer built with Three.js and React.',
          technologies: ['Three.js', 'React', 'TypeScript'],
        },
      ],
      certifications: [],
      softSkills: ['Product Sense', 'Visual Craft', 'Rapid Prototyping'],
      missingFields: ['phone', 'certifications'],
      extractionConfidence: 91,
    },
    skills: [
      { id: 9, skillName: 'TypeScript', category: 'technical', proficiency: 'verified' },
      { id: 10, skillName: 'React', category: 'technical', proficiency: 'verified' },
      { id: 11, skillName: 'Three.js', category: 'technical', proficiency: 'verified' },
      { id: 12, skillName: 'Node.js', category: 'technical', proficiency: 'verified' },
      { id: 13, skillName: 'REST APIs', category: 'technical', proficiency: 'verified' },
      { id: 14, skillName: 'SQL', category: 'technical', proficiency: 'verified' },
    ],
    resumes: [
      {
        id: 302,
        fileName: 'elena_rostova_profile.docx',
        fileType: 'docx',
        fileSize: 142800,
        parseStatus: 'parsed',
        uploadedAt: '2026-12-14T11:20:00Z',
        rawTextPreview:
          'ELENA ROSTOVA — Full-Stack Product Engineer. TypeScript, React, Three.js, Node.js, REST APIs, SQL. MetricFlow GmbH (2022-Present)...',
        rawText:
          'ELENA ROSTOVA\nFull-Stack Product Engineer\n\nEXPERIENCE\nMetricFlow GmbH (2022–Present)\n• Built WebGL neural telemetry visualization with Three.js and React.\n• Designed REST endpoints backed by relational SQL databases.',
      },
    ],
    matches: [
      {
        id: 402,
        jobId: 101,
        candidateId: 202,
        overallScore: 79,
        requiredSkillScore: 76,
        preferredSkillScore: 72,
        experienceScore: 82,
        educationScore: 84,
        projectScore: 88,
        recommendation: 'Good Match',
        stage: 'Under Review',
        humanOverrideScore: null,
        humanOverrideNote: null,
        jobTitle: 'Senior Full-Stack AI Engineer',
        jobDepartment: 'AI Platform',
        screeningResult: {
          id: 502,
          matchId: 402,
          matchedRequiredSkills: ['TypeScript', 'React', 'Node.js', 'REST APIs'],
          missingRequiredSkills: ['PostgreSQL', 'LLM Orchestration'],
          matchedPreferredSkills: ['Three.js'],
          evidenceQuotes: [
            {
              criterion: '3D & Frontend Architecture',
              quote: 'Built WebGL neural telemetry visualization with Three.js and React.',
              source: 'MetricFlow GmbH',
            },
          ],
          scoreBreakdownExplanation:
            'Strong TypeScript, React, and Three.js product execution; missing explicit LLM orchestration and PostgreSQL optimization evidence.',
          biasAuditNote:
            'Evaluated strictly on job-related skills, experience, education, and project evidence.',
        },
        report: {
          id: 602,
          matchId: 402,
          extractedFacts: [
            '4 years product engineering experience',
            'B.S. Software Systems, TU Berlin (2022)',
          ],
          aiInterpretations: [
            'High impact on UI/3D engineering; would benefit from structured LLM workflow onboarding.',
          ],
          strengths: ['Strong Three.js & React craft', 'Clean API design'],
          potentialGaps: ['No documented LLM orchestration experience'],
          interviewQuestions: [
            {
              category: 'AI Integration',
              question: 'How would you handle prompt-injection defense and JSON validation in an LLM-backed API?',
              rationale: 'Tests foundational AI engineering judgment.',
            },
          ],
          executiveSummary:
            'Elena Rostova achieves 79% match with exceptional frontend and 3D WebGL alignment.',
          generatedAt: '2026-12-14T11:22:00Z',
        },
      },
    ],
    topScore: 79,
  },
  {
    id: 203,
    fullName: 'Marcus Chen',
    email: 'marcus.chen.demo@example.com',
    phone: '+1 415 555 0192',
    location: 'San Francisco',
    currentTitle: 'NLP Research Engineer',
    yearsExperience: 3,
    highestEducation: 'M.S. Machine Learning, UC Berkeley',
    summary:
      'Applied NLP engineer building LangGraph multi-agent extraction graphs and bias auditing suites.',
    source: 'Demo Workspace (PDF)',
    createdAt: '2026-12-15T14:00:00Z',
    extractedProfile: {
      education: [
        { degree: 'M.S. Machine Learning', institution: 'UC Berkeley', year: '2023', field: 'NLP & Fairness' },
      ],
      workExperience: [
        {
          role: 'NLP Research Engineer',
          company: 'Lexicon Labs',
          duration: '2023–Present',
          highlights: [
            'Built multi-agent LangGraph extraction graphs using FastAPI and semantic embeddings.',
            'Authored counterfactual fairness harness reducing proxy correlation by 62%.',
          ],
        },
      ],
      projects: [
        {
          name: 'DocuGraph Parser',
          description: 'Layout-aware PDF/DOCX semantic chunker with citation grounding.',
          technologies: ['Python', 'FastAPI', 'Embeddings'],
        },
      ],
      certifications: [],
      softSkills: ['Research Rigor', 'Technical Writing'],
      missingFields: ['certifications'],
      extractionConfidence: 95,
    },
    skills: [
      { id: 15, skillName: 'Python', category: 'technical', proficiency: 'verified' },
      { id: 16, skillName: 'NLP', category: 'technical', proficiency: 'verified' },
      { id: 17, skillName: 'Embeddings', category: 'technical', proficiency: 'verified' },
      { id: 18, skillName: 'SQL', category: 'technical', proficiency: 'verified' },
      { id: 19, skillName: 'LangGraph', category: 'technical', proficiency: 'verified' },
      { id: 20, skillName: 'FastAPI', category: 'technical', proficiency: 'verified' },
    ],
    resumes: [
      {
        id: 303,
        fileName: 'marcus_chen_nlp.pdf',
        fileType: 'pdf',
        fileSize: 165000,
        parseStatus: 'parsed',
        uploadedAt: '2026-12-15T14:00:00Z',
        rawTextPreview:
          'MARCUS CHEN — NLP Research Engineer. M.S. Machine Learning, UC Berkeley. Python, NLP, Embeddings, LangGraph, FastAPI...',
        rawText:
          'MARCUS CHEN\nNLP Research Engineer\n\nEXPERIENCE\nLexicon Labs (2023–Present)\n• Built multi-agent LangGraph extraction graphs using FastAPI and semantic embeddings.\n• Authored counterfactual fairness harness reducing proxy correlation by 62%.',
      },
    ],
    matches: [
      {
        id: 403,
        jobId: 102,
        candidateId: 203,
        overallScore: 91,
        requiredSkillScore: 92,
        preferredSkillScore: 94,
        experienceScore: 86,
        educationScore: 96,
        projectScore: 94,
        recommendation: 'Strong Match',
        stage: 'Interview',
        humanOverrideScore: null,
        humanOverrideNote: null,
        jobTitle: 'Applied NLP & ML Engineer',
        jobDepartment: 'Machine Learning',
        screeningResult: {
          id: 503,
          matchId: 403,
          matchedRequiredSkills: ['Python', 'NLP', 'Embeddings', 'SQL'],
          missingRequiredSkills: ['Evaluation Metrics'],
          matchedPreferredSkills: ['LangGraph', 'FastAPI'],
          evidenceQuotes: [
            {
              criterion: 'LangGraph & Fairness',
              quote: 'Authored counterfactual fairness harness reducing proxy correlation by 62%.',
              source: 'Lexicon Labs',
            },
          ],
          scoreBreakdownExplanation:
            'High alignment with Applied NLP & ML Engineer role backed by UC Berkeley ML degree and LangGraph fairness tooling.',
          biasAuditNote:
            'Evaluated strictly on job-related skills, experience, education, and project evidence.',
        },
        report: {
          id: 603,
          matchId: 403,
          extractedFacts: [
            'M.S. Machine Learning, UC Berkeley (2023)',
            'Built LangGraph extraction workflows and counterfactual fairness suite',
          ],
          aiInterpretations: [
            'Directly suited for HireWise explainability and bias audit engineering.',
          ],
          strengths: ['Direct fairness & counterfactual evaluation work', 'LangGraph + FastAPI stack'],
          potentialGaps: ['Vertex AI deployment not listed'],
          interviewQuestions: [
            {
              category: 'Fairness Engineering',
              question: 'Walk through the counterfactual perturbations you used to test proxy correlation.',
              rationale: 'Validates responsible AI testing depth.',
            },
          ],
          executiveSummary:
            'Marcus Chen scores 91% match for Applied NLP & ML Engineer and is scheduled in the Interview stage.',
          generatedAt: '2026-12-15T14:05:00Z',
        },
      },
    ],
    topScore: 91,
  },
];

export function buildDemoDashboard(
  jobs: JobOpening[],
  candidates: CandidateProfile[],
): DashboardSnapshot {
  const allMatches = candidates.flatMap((c) =>
    c.matches.map((m) => ({
      ...m,
      candidateName: c.fullName,
      candidateTitle: c.currentTitle,
      candidateYears: c.yearsExperience,
      candidateSkills: c.skills.map((s) => s.skillName),
    })),
  );

  const stages = [
    'New Applications',
    'Resume Processing',
    'Screening',
    'Under Review',
    'Shortlisted',
    'Interview',
    'Selected',
    'Rejected',
  ];

  const skillFreq = new Map<string, number>();
  for (const c of candidates) {
    for (const s of c.skills) {
      skillFreq.set(s.skillName, (skillFreq.get(s.skillName) ?? 0) + 1);
    }
  }

  return {
    kpis: {
      totalCandidates: candidates.length,
      activeJobs: jobs.filter((j) => j.status === 'open').length,
      totalJobs: jobs.length,
      resumesProcessed: candidates.reduce((a, c) => a + c.resumes.length, 0),
      awaitingReview: allMatches.filter((m) =>
        ['New Applications', 'Resume Processing', 'Screening', 'Under Review'].includes(m.stage),
      ).length,
      shortlistedCount: allMatches.filter((m) =>
        ['Shortlisted', 'Interview', 'Selected'].includes(m.stage),
      ).length,
      avgMatchScore:
        allMatches.length > 0
          ? Math.round(allMatches.reduce((a, m) => a + m.overallScore, 0) / allMatches.length)
          : 0,
    },
    stageCounts: stages.map((stage) => ({
      stage,
      count: allMatches.filter((m) => m.stage === stage).length,
    })),
    topSkills: Array.from(skillFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([skill, count]) => ({ skill, count })),
    scoreBuckets: [
      { range: '90–100%', count: allMatches.filter((m) => m.overallScore >= 90).length },
      { range: '75–89%', count: allMatches.filter((m) => m.overallScore >= 75 && m.overallScore < 90).length },
      { range: '60–74%', count: allMatches.filter((m) => m.overallScore >= 60 && m.overallScore < 75).length },
      { range: '<60%', count: allMatches.filter((m) => m.overallScore < 60).length },
    ],
    recentJobs: jobs.slice(0, 4),
    topMatches: [...allMatches].sort((a, b) => b.overallScore - a.overallScore).slice(0, 5),
    recentActivities: [
      {
        id: 1,
        action: 'DEMO_MODE_ACTIVE',
        entityType: 'workspace',
        details: 'Demo workspace loaded — sign in with Google to persist resumes & jobs to PostgreSQL',
        createdAt: new Date().toISOString(),
      },
      {
        id: 2,
        action: 'CANDIDATE_SCREENED',
        entityType: 'match',
        details: 'Sample candidate Aarav Mehta screened for Senior Full-Stack AI Engineer (94%)',
        createdAt: '2026-12-14T09:16:00Z',
      },
      {
        id: 3,
        action: 'STAGE_UPDATED',
        entityType: 'match',
        details: 'Sample candidate Marcus Chen moved to Interview stage',
        createdAt: '2026-12-15T14:05:00Z',
      },
    ],
  };
}

export const DEMO_ADMIN_OVERVIEW: AdminOverviewData = {
  users: [
    {
      id: 1,
      uid: 'demo-admin',
      email: 'alex.director@hirewise.ai',
      fullName: 'Alex Mercer (Demo)',
      avatarUrl: '/src/assets/images/avatar_admin_director_1797498993658.jpg',
      role: 'admin',
      status: 'active',
      createdAt: '2026-12-01T08:00:00Z',
    },
    {
      id: 2,
      uid: 'demo-recruiter',
      email: 'claire.lead@hirewise.ai',
      fullName: 'Claire Lin (Demo)',
      avatarUrl: '/src/assets/images/avatar_recruiter_lead_1797498993340.jpg',
      role: 'recruiter',
      status: 'active',
      createdAt: '2026-12-05T10:00:00Z',
    },
  ],
  logs: [
    {
      id: 1,
      userId: 1,
      action: 'DEMO_AUDIT_INIT',
      entityType: 'system',
      details: 'Demo RBAC audit view active. Sign in with Google for live Cloud SQL logs.',
      createdAt: new Date().toISOString(),
    },
  ],
  totals: {
    users: 2,
    jobs: 2,
    candidates: 3,
    screenings: 3,
  },
  settings: [
    {
      id: 1,
      key: 'retention_policy',
      value: { defaultDays: 90, autoPurgeRejected: false, humanReviewRequired: true },
      updatedAt: new Date().toISOString(),
    },
  ],
};

import { jsPDF } from 'jspdf';
import type { CandidateMatch, CandidateProfile } from '../types/hirewise.ts';

export function exportScreeningReportPdf(candidate: CandidateProfile, match: CandidateMatch) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const addHeading = (title: string) => {
    ensureSpace(32);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addBody = (text: string, indent = 0, boldPrefix?: string) => {
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    const fullText = boldPrefix ? `${boldPrefix} ${text}` : text;
    const lines = doc.splitTextToSize(fullText, maxWidth - indent) as string[];
    ensureSpace(lines.length * 14 + 6);
    doc.setFont('helvetica', 'normal');
    for (const line of lines) {
      doc.text(line, margin + indent, y);
      y += 14;
    }
    y += 3;
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('HireWise AI — Explainable Candidate Screening Report', margin, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Generated ${new Date().toLocaleDateString()} · Human-Reviewed Decision Support`,
    margin,
    58,
  );

  y = 114;

  // Candidate & Role Summary
  const effectiveScore = match.humanOverrideScore ?? match.overallScore;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(candidate.fullName, margin, y);
  doc.setFontSize(14);
  doc.setTextColor(79, 70, 229);
  doc.text(`${effectiveScore}% Match`, pageWidth - margin, y, { align: 'right' });
  y += 18;

  addBody(
    `Target Role: ${match.jobTitle} (${match.jobDepartment}) · Stage: ${match.stage} · Recommendation: ${match.recommendation}`,
  );
  addBody(
    `Current Title: ${candidate.currentTitle || 'Not specified'} · Experience: ${candidate.yearsExperience} yrs · Education: ${candidate.highestEducation || 'Not specified'}`,
  );

  if (match.humanOverrideScore !== null) {
    addBody(
      `Human Reviewer Override: ${match.humanOverrideScore}% (AI Baseline: ${match.overallScore}%) — Note: ${match.humanOverrideNote || 'Reviewed'}`,
    );
  }

  // Score Breakdown
  addHeading('1. Weighted Criteria Breakdown');
  addBody(
    `Required Skills: ${match.requiredSkillScore}% · Preferred Skills: ${match.preferredSkillScore}% · Work Experience: ${match.experienceScore}% · Education: ${match.educationScore}% · Projects: ${match.projectScore}%`,
  );
  if (match.screeningResult?.scoreBreakdownExplanation) {
    addBody(match.screeningResult.scoreBreakdownExplanation);
  }

  // Skill Alignment
  addHeading('2. Job Requirement Comparison');
  addBody(
    (match.screeningResult?.matchedRequiredSkills || []).join(', ') || 'None identified',
    0,
    'Matched Required Skills:',
  );
  addBody(
    (match.screeningResult?.missingRequiredSkills || []).join(', ') || 'None',
    0,
    'Missing Required Skills:',
  );
  addBody(
    (match.screeningResult?.matchedPreferredSkills || []).join(', ') || 'None',
    0,
    'Matched Preferred Skills:',
  );

  // Evidence Quotes
  if (match.screeningResult?.evidenceQuotes?.length) {
    addHeading('3. Resume Evidence Citations');
    for (const ev of match.screeningResult.evidenceQuotes) {
      addBody(`"${ev.quote}" (${ev.source})`, 8, `[${ev.criterion}]`);
    }
  }

  // Facts vs Interpretations
  if (match.report) {
    addHeading('4. Extracted Facts vs. AI Interpretations');
    addBody('Verified Facts Extracted from Resume:', 0);
    for (const fact of match.report.extractedFacts) {
      addBody(`• ${fact}`, 10);
    }
    addBody('AI Analytical Interpretations (Advisory Only):', 0);
    for (const interp of match.report.aiInterpretations) {
      addBody(`• ${interp}`, 10);
    }

    addHeading('5. Strengths & Potential Gaps');
    for (const s of match.report.strengths) {
      addBody(`+ ${s}`, 8);
    }
    for (const g of match.report.potentialGaps) {
      addBody(`- ${g}`, 8);
    }

    if (match.report.interviewQuestions.length > 0) {
      addHeading('6. Suggested Structured Interview Questions');
      match.report.interviewQuestions.forEach((q, idx) => {
        addBody(`${idx + 1}. [${q.category}] ${q.question}`, 0);
        addBody(`Rationale: ${q.rationale}`, 12);
      });
    }
  }

  // Responsible AI Footer
  addHeading('Responsible AI & Bias Audit Notice');
  addBody(
    match.screeningResult?.biasAuditNote ||
      'Evaluated strictly on job-related skills, experience, education, and project evidence. Final hiring decisions require human review.',
  );

  const safeName = candidate.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  doc.save(`hirewise_screening_${safeName}.pdf`);
}

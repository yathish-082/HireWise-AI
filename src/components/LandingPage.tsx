import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  FileText,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Moon,
  Users,
} from 'lucide-react';
import { NeuralCore3D } from './NeuralCore3D.tsx';
import { FlipCard } from './FlipCard.tsx';

interface LandingPageProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onGetStarted: () => void;
  onExploreDemo: () => void;
}

const FAQS = [
  {
    q: 'Does HireWise AI automatically reject candidates?',
    a: 'No. HireWise AI is strictly a human-in-the-loop decision support platform. Every candidate receives a transparent, evidence-backed breakdown and remains open for recruiter review, manual override, and stage progression.',
  },
  {
    q: 'How are protected characteristics and bias handled?',
    a: 'Our screening agents explicitly exclude age, gender, ethnicity, religion, photographs, and demographic proxies. Scoring is calculated strictly from required skills, preferred skills, work experience, education, and project evidence.',
  },
  {
    q: 'What resume formats are supported for batch upload?',
    a: 'Recruiters can drag and drop single or multiple PDF, DOCX, and TXT resumes. The backend extracts raw document text, sanitizes against prompt-injection directives, and structures verified candidate profiles.',
  },
  {
    q: 'Can recruiters customize how candidates are scored?',
    a: 'Yes. Each job opening supports configurable percentage weights across Required Skills, Preferred Skills, Work Experience, Education, and Projects, plus manual recruiter score overrides with audit notes.',
  },
];

export function LandingPage({
  theme,
  onToggleTheme,
  onGetStarted,
  onExploreDemo,
}: LandingPageProps) {
  const [activeLayer, setActiveLayer] = useState<'parsing' | 'matching' | 'explainability'>('matching');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [imgError, setImgError] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900 dark:bg-[#070B16] dark:text-slate-100 transition-colors">
      {/* Top Bar Contract: Zone 1 Brand — Zone 2 4 Nav Links — Zone 3 Primary Action */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#070B16]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            HireWise AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#workflow" className="hover:text-[#1D7AFC] dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#capabilities" className="hover:text-[#1D7AFC] dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#architecture" className="hover:text-[#1D7AFC] dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0">
              AI Architecture
            </a>
            <a href="#security" className="hover:text-[#1D7AFC] dark:hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0">
              Responsible AI
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGetStarted}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1D7AFC] hover:bg-[#1565D8] rounded-full transition-colors whitespace-nowrap shrink-0 shadow-sm shadow-blue-500/20"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(29,122,252,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(59,130,246,0.08),_transparent_50%)]" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-stretch">
              {/* Left Proposition Column */}
              <div className="lg:col-span-6 flex flex-col justify-center">
                <div className="flex items-center gap-3 text-xs font-medium text-[#1D7AFC] dark:text-cyan-400 mb-5">
                  <span>Explainable Candidate Screening</span>
                  <span aria-hidden="true">·</span>
                  <span>Human-Reviewed Pipelines</span>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    aria-label="Toggle color theme"
                    className="ml-auto inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[#1D7AFC] dark:hover:text-cyan-400 transition-colors"
                  >
                    {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
                  </button>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] text-balance">
                  Recruit Smarter. Discover Better Talent.
                </h1>

                <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  Automate multi-resume PDF and DOCX parsing, run structured Gemini evaluation agents against your exact job criteria, and inspect transparent evidence before every shortlisting decision.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onGetStarted}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#1D7AFC] to-[#3B82F6] hover:from-[#1565D8] hover:to-[#2563EB] text-white font-semibold text-sm transition-colors shadow-lg shadow-blue-500/25 whitespace-nowrap shrink-0"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onExploreDemo}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:border-[#1D7AFC] dark:hover:border-cyan-400 text-slate-800 dark:text-slate-100 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Explore Platform</span>
                  </button>
                </div>

                {/* Interactive 3D Neural Layer Switcher */}
                <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800/80">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                    Inspect Live 3D Agent Topology
                  </p>
                  <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-300/60 dark:border-slate-800">
                    {(
                      [
                        { id: 'parsing', label: 'Resume Parsing' },
                        { id: 'matching', label: 'Semantic Matching' },
                        { id: 'explainability', label: 'Explainable Reports' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveLayer(tab.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          activeLayer === tab.id
                            ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 3D Neural Core Canvas */}
              <div className="lg:col-span-6 min-h-[280px] sm:min-h-[380px] lg:min-h-[480px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#070B16] relative overflow-hidden">
                <NeuralCore3D activeLayer={activeLayer} className="w-full h-full min-h-[280px] sm:min-h-[380px] lg:min-h-[480px]" />
                <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-300 bg-[#070B16]/80 border border-slate-800 rounded-xl px-4 py-2.5">
                  <span>
                    Active Layer:{' '}
                    <strong className="text-cyan-400 font-medium">
                      {activeLayer === 'parsing'
                        ? 'Document Extraction & Sanitization'
                        : activeLayer === 'matching'
                          ? 'Weighted Criteria Scoring Engine'
                          : 'Evidence Citation & Interview Synthesis'}
                    </strong>
                  </span>
                  <span className="hidden sm:inline text-slate-400">Drag to orbit</span>
                </div>
              </div>
            </div>

            {/* Key Platform Metrics Strip */}
            <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-b border-slate-200 dark:border-slate-800 py-6">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  5 Agents
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Modular Gemini orchestration graph
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  PDF & DOCX
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Batch resume parsing without fabrication
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  8 Stages
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Human-controlled recruitment pipeline
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  0 Auto-Rejects
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Advisory scoring with human override
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="workflow" className="py-16 lg:py-24 border-t border-slate-200 dark:border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                End-to-End Screening Built for Human Judgment
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400 text-base leading-relaxed">
                Every resume moves through a verifiable pipeline that extracts facts first, computes transparent job-fit scores, and documents supporting quotes.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  num: '01. Define Job Criteria',
                  desc: 'Author structured job openings with required vs. preferred skills and customizable scoring weights, assisted by Gemini.',
                  icon: Sliders,
                },
                {
                  num: '02. Batch Resume Parsing',
                  desc: 'Upload multiple PDF, DOCX, or TXT resumes. Untrusted text is sanitized and mapped into verified experience, skills, and education.',
                  icon: FileText,
                },
                {
                  num: '03. Explainable Matching',
                  desc: 'Weighted agents compute 5 sub-scores with verbatim resume quotes and clearly separate facts from AI interpretations.',
                  icon: Sparkles,
                },
                {
                  num: '04. Compare & Shortlist',
                  desc: 'Compare 2–4 candidates side by side, export PDF screening reports, override scores, and advance stages manually.',
                  icon: Users,
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.num}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.3 }}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 flex items-center justify-center mb-4">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                        {step.num}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interactive Flashcard Capabilities */}
        <section id="capabilities" className="py-16 lg:py-24 bg-slate-100/70 dark:bg-[#090E1C] border-t border-slate-200 dark:border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                  Interactive Screening Intelligence
                </h2>
                <p className="mt-3 text-slate-600 dark:text-slate-400 text-base">
                  Flip any capability card to inspect how HireWise AI structures evidence without cluttering your recruiting workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={onExploreDemo}
                className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Open Interactive Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FlipCard
                heightClass="h-64"
                front={
                  <div>
                    <p className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                      Multi-Agent Extraction
                    </p>
                    <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-2">
                      Zero-Hallucination Resume Parsing
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                      Extracts education, roles, certifications, and project stack strictly from uploaded documents while flagging missing fields transparently.
                    </p>
                  </div>
                }
                back={
                  <div className="space-y-2.5">
                    <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Structured Output Guarantees
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <li>• PDF (unpdf) & DOCX (mammoth) extraction</li>
                      <li>• Prompt-injection delimiter sanitization</li>
                      <li>• Explicit missingFields array when data is absent</li>
                      <li>• Stored in normalized PostgreSQL candidate tables</li>
                    </ul>
                  </div>
                }
              />

              <FlipCard
                heightClass="h-64"
                front={
                  <div>
                    <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
                      Configurable Scoring
                    </p>
                    <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-2">
                      Transparent Weighted Rubrics
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                      Adjust criteria weights per job opening and audit exact sub-scores across skills, experience, education, and projects.
                    </p>
                  </div>
                }
                back={
                  <div className="space-y-2.5">
                    <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Default Weight Formula
                    </h4>
                    <div className="space-y-1.5 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      <div className="flex justify-between"><span>Required Skills</span><span>40%</span></div>
                      <div className="flex justify-between"><span>Work Experience</span><span>25%</span></div>
                      <div className="flex justify-between"><span>Preferred Skills</span><span>15%</span></div>
                      <div className="flex justify-between"><span>Education</span><span>10%</span></div>
                      <div className="flex justify-between"><span>Project Depth</span><span>10%</span></div>
                    </div>
                  </div>
                }
              />

              <FlipCard
                heightClass="h-64"
                front={
                  <div>
                    <p className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
                      Decision Support
                    </p>
                    <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-2">
                      Side-by-Side Comparison & PDF Reports
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                      Compare up to 4 candidates with radar skill charts, tailored interview questions, and one-click PDF reports.
                    </p>
                  </div>
                }
                back={
                  <div className="space-y-2.5">
                    <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Report Structure
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <li>• Extracted Facts vs. AI Interpretations</li>
                      <li>• Verbatim resume evidence citations</li>
                      <li>• Strengths & potential skill gaps</li>
                      <li>• 4 role-specific interview questions</li>
                    </ul>
                  </div>
                }
              />
            </div>
          </div>
        </section>

        {/* AI Technology Architecture Showcase */}
        <section id="architecture" className="py-16 lg:py-24 border-t border-slate-200 dark:border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-[#0B1120] min-h-[300px]">
                {!imgError ? (
                  <img
                    src="/src/assets/images/feature_screening_core_1797498993032.jpg"
                    alt="HireWise AI multi-layered candidate screening core"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-slate-400">
                    <Layers className="w-12 h-12 text-indigo-400 mb-3" />
                    <p className="text-sm font-medium">Multi-Agent Screening Architecture</p>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                  Production Full-Stack Stack
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-2 text-balance">
                  Five Specialized Agents Backed by PostgreSQL
                </h2>
                <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                  Built on Node.js, Express, Drizzle ORM, Cloud SQL PostgreSQL, Firebase Authentication, and the Google Gemini Interactions API with structured JSON outputs.
                </p>

                <div className="mt-6 space-y-4">
                  {[
                    {
                      name: 'Resume Parsing & Sanitization Agent',
                      detail: 'Transforms raw PDF/DOCX text into normalized candidate records.',
                    },
                    {
                      name: 'Job Description Structuring Agent',
                      detail: 'Generates balanced requirements, responsibilities, and skill matrices.',
                    },
                    {
                      name: 'Matching, Explanation & Report Pipeline',
                      detail: 'Scores candidates deterministically from weights and cites resume lines.',
                    },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4"
                    >
                      <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Security & Responsible AI */}
        <section id="security" className="py-16 lg:py-24 bg-slate-100/70 dark:bg-[#090E1C] border-t border-slate-200 dark:border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Security, Privacy & Responsible AI Guardrails
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400 text-base">
                Designed to assist recruiting teams transparently while protecting candidate privacy and preventing automated bias.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6">
                <Scale className="w-6 h-6 text-indigo-500 mb-3" />
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Criteria-Only Evaluation
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  Protected traits, photos, age, gender, religion, and demographic attributes are excluded from scoring. Human override controls remain prominent.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6">
                <ShieldCheck className="w-6 h-6 text-cyan-500 mb-3" />
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Prompt-Injection Defense
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  Uploaded resumes are validated for magic bytes, size limits, and sanitized as untrusted text before entering Gemini interactions.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6">
                <Lock className="w-6 h-6 text-violet-500 mb-3" />
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Scoped Access & Deletion
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  Authenticated routes isolate recruiter workspaces, audit every stage change, and support instant candidate data deletion and retention policies.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 lg:py-24 border-t border-slate-200 dark:border-slate-800/80">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-center mb-8">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between text-left gap-4"
                    >
                      <span className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-800 dark:text-slate-200">HireWise AI</span>
            <span aria-hidden="true">·</span>
            <span>Intelligent Candidate Screening & Recruitment Automation</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#workflow" className="hover:text-slate-900 dark:hover:text-white">Workflow</a>
            <a href="#security" className="hover:text-slate-900 dark:hover:text-white">Responsible AI</a>
            <button type="button" onClick={onGetStarted} className="hover:text-slate-900 dark:hover:text-white">
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

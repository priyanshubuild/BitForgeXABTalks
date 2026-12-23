import React, { useState } from 'react';
import {
  BrainCircuit,
  Sparkles,
  MessageSquare,
  Target,
  Shield,
  BarChart3,
  ArrowRight,
  Cpu,
  Database,
  Zap,
  Sun,
  Moon,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  GitBranch,
  Layers,
  BookOpen,
  FileCheck2,
  Bot,
} from 'lucide-react';

const PREVIEW_SCENARIOS = [
  {
    id: 'strong',
    label: 'Strong',
    chipClass: 'chip-green',
    Icon: CheckCircle2,
    candidate: { initials: 'SJ', name: 'Sarah Johnson', role: 'Senior Data Engineer · Day 8' },
    signal: '1st Try Pass',
    signalClass: 'chip-blue',
    question:
      'On Day 8 you passed Vector Databases on the first try. How did you combine metadata filtering with similarity search in ChromaDB so irrelevant chunks never leaked into RAG context?',
    answer:
      "We pre-filtered using Chroma's `where` clause on `tenant_id` and `doc_type` before HNSW scoring, then reranked the top 12 candidates with a cross-encoder so precision stayed above 0.88 even on multi-tenant queries.",
    verdict: 'STRONG · ADVANCE',
    action: 'next_action: advance_topic',
    note:
      'Candidate named concrete Chroma pre-filtering mechanics, multi-tenant hygiene, and a measurable precision/reranking tradeoff. Advancing to Day 10 Retrieval Engine.',
  },
  {
    id: 'vague',
    label: 'Needs Depth',
    chipClass: 'chip-amber',
    Icon: AlertTriangle,
    candidate: { initials: 'DM', name: 'David Miller', role: 'Business Analyst · Day 22' },
    signal: '4 Attempts',
    signalClass: 'chip-amber',
    question:
      'Multi-Agent Orchestration took you 4 attempts. Walk me through how you decomposed tasks across agents and handled failure when one agent returned malformed output.',
    answer:
      'I used multiple agents to split the work and added prompts so they worked together nicely and handled errors if something went wrong.',
    verdict: 'NEEDS DEPTH · RETRY 1/2',
    action: 'next_action: probe_deeper',
    note:
      'Answer stays high-level without naming routing topology, schema validation, or retry backoff. Holding on Day 22 and asking for a concrete failure-recovery step.',
  },
  {
    id: 'off_topic',
    label: 'Off-Topic',
    chipClass: 'chip-red',
    Icon: XCircle,
    candidate: { initials: 'AT', name: 'Alex Turner', role: 'Backend Engineer · Day 13' },
    signal: 'Gap Probe',
    signalClass: 'chip-red',
    question:
      'For Day 13 Function Calling & Structured Outputs, how do you enforce valid JSON schemas from an LLM before passing tool arguments into production services?',
    answer:
      'For session persistence in FastAPI, storing dicts in memory breaks on hot-reload, so I prefer SQLite or Redis with TTL cleanup for longer conversations.',
    verdict: 'OFF-TOPIC · RE-ASK',
    action: 'next_action: call_out_and_reask',
    note:
      'Response describes FastAPI session storage rather than tool-calling schema enforcement. Flagged off-topic and re-asked on Day 13 before advancing.',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    icon: GitBranch,
    title: 'Profile & Signal Ingestion',
    desc: 'Reads every candidate’s 31-day mission history—first-try wins, repeated struggles, and skipped days—to build a personalized interview agenda.',
    detail: 'candidates.json → prioritized target_days[]',
  },
  {
    num: '02',
    icon: MessageSquare,
    title: 'Adaptive Cross-Examination',
    desc: 'Evaluates each response for relevance, depth, and technical correctness before deciding whether to advance, probe deeper, or call out an off-topic answer.',
    detail: 'state machine · 2-attempt retry cap',
  },
  {
    num: '03',
    icon: FileCheck2,
    title: 'Evidence-Backed Report',
    desc: 'Synthesizes topic-by-topic verdicts, verified strengths, real curriculum gaps, and concrete next steps into a copyable & downloadable evaluation report.',
    detail: 'summary · strengths · gaps · next[]',
  },
];

const MODULES = [
  {
    n: 1,
    range: 'Days 1–3',
    title: 'Environment & Tooling',
    desc: 'Sets up local LLM workflows, Python tooling, FastAPI health endpoints, React + Vite apps, and Git hygiene.',
    days: [
      { day: 1, title: 'VS Code & Python Environment Setup' },
      { day: 2, title: 'Local LLM & AI Coding Assistant Setup' },
      { day: 3, title: 'First AI Project, React Frontend & GitHub' },
    ],
    tools: ['Python', 'Ollama', 'FastAPI', 'React', 'Vite', 'Git'],
  },
  {
    n: 2,
    range: 'Days 4–6',
    title: 'Data Foundations',
    desc: 'Focuses on ingestion pipelines, document parsing, cleaning noisy inputs, and structured chunking strategies.',
    days: [
      { day: 4, title: 'Data Collection & Document Parsing' },
      { day: 5, title: 'Cleaning, Normalization & Metadata' },
      { day: 6, title: 'Chunking Strategies for Retrieval' },
    ],
    tools: ['PyPDF', 'Pandas', 'JSON Schema', 'Chunking'],
  },
  {
    n: 3,
    range: 'Days 7–10',
    title: 'Embeddings & Vector Search',
    desc: 'Covers dense vector representations, cosine similarity, vector databases, metadata filtering, and retrieval ranking.',
    days: [
      { day: 7, title: 'Embeddings Explained' },
      { day: 8, title: 'Vector Databases Overview' },
      { day: 10, title: 'Retrieval & Matching Engine' },
    ],
    tools: ['Embeddings', 'ChromaDB', 'Pinecone', 'HNSW', 'Reranking'],
  },
  {
    n: 4,
    range: 'Days 11–15',
    title: 'LLM Core, Prompting & Fine-Tuning',
    desc: 'Deep dives into RAG pipelines, prompt design, function calling, structured JSON outputs, and model adaptation.',
    days: [
      { day: 11, title: 'RAG End-to-End & LLM API Basics' },
      { day: 12, title: 'Prompt Engineering Fundamentals' },
      { day: 13, title: 'Function Calling & Structured Outputs' },
    ],
    tools: ['Gemini', 'Tool Calling', 'Pydantic', 'Few-Shot'],
  },
  {
    n: 5,
    range: 'Days 16–20',
    title: 'Chatbot Application Build',
    desc: 'Turns prototypes into full-stack conversational apps with FastAPI APIs, streaming UX, and persistent context memory.',
    days: [
      { day: 16, title: 'Chatbot Backend & API Integration' },
      { day: 17, title: 'Chatbot Frontend Development' },
      { day: 18, title: 'Streaming Responses' },
      { day: 20, title: 'Conversation Memory & Context Management' },
    ],
    tools: ['FastAPI', 'SSE Streaming', 'React', 'SQLite', 'Context Window'],
  },
  {
    n: 6,
    range: 'Days 21–24',
    title: 'Agentic AI & MCP',
    desc: 'Explores autonomous workflows, multi-agent orchestration, failure recovery, and standardized Model Context Protocol tools.',
    days: [
      { day: 21, title: 'LangChain Agents' },
      { day: 22, title: 'Multi-Agent Orchestration' },
      { day: 23, title: 'Model Context Protocol (MCP)' },
    ],
    tools: ['LangChain', 'Multi-Agent', 'MCP', 'Tool Schemas'],
  },
  {
    n: 7,
    range: 'Days 25–28',
    title: 'Evaluation, Security & Deployment',
    desc: 'Hardens applications with automated evals, guardrails, privacy controls, Docker containers, and Kubernetes rollouts.',
    days: [
      { day: 27, title: 'Security, Privacy & Guardrails' },
      { day: 28, title: 'Docker & Kubernetes Deployment' },
    ],
    tools: ['Guardrails', 'Docker', 'Kubernetes', 'CI/CD'],
  },
  {
    n: 8,
    range: 'Days 29–31',
    title: 'Production & Capstone',
    desc: 'Brings observability, telemetry, latency tracking, and end-to-end architecture together in a production capstone demo.',
    days: [
      { day: 29, title: 'Monitoring, Logging & Observability' },
      { day: 31, title: 'Capstone Project & Final Demo' },
    ],
    tools: ['Observability', 'Tracing', 'Latency SLOs', 'Capstone'],
  },
];

const FEATURES = [
  {
    icon: Shield,
    tone: 'blue',
    wide: true,
    title: 'Strict Evaluator Guardrails',
    desc: 'Every candidate reply is judged against the exact day being tested before state changes. Off-topic, vague, skipped, or incorrect answers trigger a focused re-ask with a 2-attempt cap instead of silently advancing.',
  },
  {
    icon: Database,
    tone: 'indigo',
    title: 'Breeth Memory Graph',
    desc: 'Tracks candidate facts across turns asynchronously so follow-ups feel continuous without slowing down the interview loop.',
  },
  {
    icon: Target,
    tone: 'green',
    title: 'Verified Coverage Gate',
    desc: 'Guarantees at least 8 substantive turns across 4+ curriculum days before unlocking the final evaluation report.',
  },
  {
    icon: BarChart3,
    tone: 'amber',
    title: 'Actionable Reports',
    desc: 'Produces structured summaries, strengths, growth gaps, and next steps with one-click copy and Markdown export.',
  },
  {
    icon: Cpu,
    tone: 'blue',
    title: '3-Tier Reliability Stack',
    desc: 'Routes seamlessly across Gemini 2.5 Flash, Groq Llama 3.3 70B, and a deterministic local evaluator so demos never break.',
  },
];

const TECH = [
  { label: 'Gemini 2.5 Flash', icon: Sparkles },
  { label: 'Groq Llama 3.3', icon: Zap },
  { label: 'FastAPI + SQLite', icon: Layers },
  { label: 'Breeth Memory', icon: Database },
  { label: 'React 18 + Vite', icon: Cpu },
];

export default function LandingPage({ onStart, theme, setTheme }) {
  const [scenarioId, setScenarioId] = useState('strong');
  const [activeModuleIdx, setActiveModuleIdx] = useState(2);

  const scenario = PREVIEW_SCENARIOS.find((s) => s.id === scenarioId) || PREVIEW_SCENARIOS[0];
  const activeModule = MODULES[activeModuleIdx];

  return (
    <div className="landing-container">
      <div className="mesh-bg" />

      {/* ── Navigation ─────────────────────────────────────── */}
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <a href="#top" className="landing-nav-brand">
            <div className="landing-nav-logo">
              <BrainCircuit size={16} strokeWidth={2} />
            </div>
            <span className="landing-nav-title">BitForge</span>
            <span className="landing-nav-tag">AI Interview Agent</span>
          </a>

          <div className="landing-nav-links">
            <a href="#how-it-works">How It Works</a>
            <a href="#curriculum">Curriculum</a>
            <a href="#capabilities">Capabilities</a>
          </div>

          <div className="landing-nav-actions">
            <button
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label="Toggle color theme"
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button className="btn-primary nav-cta" onClick={onStart}>
              Launch App
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────── */}
      <section id="top" className="hero-section">
        <div className="grid-backdrop" />

        <div className="hero-copy">
          <div className="hero-eyebrow animate-fade-up" style={{ animationDelay: '0.04s' }}>
            <span className="hero-eyebrow-dot" />
            <span>Vicodathon 2026</span>
            <span className="hero-eyebrow-sep" />
            <span style={{ color: 'var(--text-3)' }}>Problem Statement 2</span>
          </div>

          <h1 className="hero-title animate-fade-up" style={{ animationDelay: '0.1s' }}>
            Build the Interviewer,
            <br />
            <span className="hero-title-gradient">Not the Interview.</span>
          </h1>

          <p className="hero-subtitle animate-fade-up" style={{ animationDelay: '0.16s' }}>
            An adaptive technical interview agent tailored to each candidate’s real 31-day AI Cohort
            journey. It verifies mastery, catches hand-waving, and delivers crisp, evidence-backed
            feedback.
          </p>

          <div className="hero-cta-row animate-fade-up" style={{ animationDelay: '0.22s' }}>
            <button className="btn-primary hero-cta" onClick={onStart}>
              Select a Candidate
              <ArrowRight size={16} strokeWidth={2} />
            </button>
            <a href="#how-it-works" className="btn-secondary hero-cta-secondary">
              See How It Works
            </a>
          </div>

          <div className="hero-metrics animate-fade-up" style={{ animationDelay: '0.28s' }}>
            {[
              { val: '20', label: 'Candidates' },
              { val: '31', label: 'Cohort Days' },
              { val: '8', label: 'Modules' },
              { val: '3-Tier', label: 'AI Fallback' },
            ].map((m) => (
              <div className="hero-metric" key={m.label}>
                <span className="hero-metric-value">{m.val}</span>
                <span className="hero-metric-label">{m.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Live Preview */}
        <div className="preview-stage animate-scale-in" style={{ animationDelay: '0.18s' }}>
          <div className="preview-glow" />
          <div className="preview-card">
            <div className="preview-header">
              <div className="preview-window-dots">
                <span />
                <span />
                <span />
              </div>
              <div className="preview-header-label">
                <span className="status-dot online" />
                Live Evaluator Preview
              </div>
            </div>

            <div className="preview-scenario-tabs" role="tablist" aria-label="Evaluation scenarios">
              {PREVIEW_SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={scenarioId === s.id}
                  className={`preview-tab ${scenarioId === s.id ? 'active' : ''}`}
                  onClick={() => setScenarioId(s.id)}
                >
                  <s.Icon
                    size={13}
                    color={
                      s.id === 'strong'
                        ? 'var(--green)'
                        : s.id === 'vague'
                          ? 'var(--amber)'
                          : 'var(--red)'
                    }
                  />
                  {s.label}
                </button>
              ))}
            </div>

            <div className="preview-body" key={scenario.id}>
              <div className="preview-candidate-strip">
                <div className="preview-candidate-info">
                  <div className="preview-avatar">{scenario.candidate.initials}</div>
                  <div>
                    <div className="preview-candidate-name">{scenario.candidate.name}</div>
                    <div className="preview-candidate-meta">{scenario.candidate.role}</div>
                  </div>
                </div>
                <span className={`chip ${scenario.signalClass}`}>{scenario.signal}</span>
              </div>

              <div className="preview-msg preview-msg-ai">
                <div className="preview-msg-role">
                  <Bot size={11} /> AI Interviewer
                </div>
                {scenario.question}
              </div>

              <div className="preview-msg preview-msg-user">
                <div className="preview-msg-role">{scenario.candidate.name}</div>
                {scenario.answer}
              </div>

              <div className="preview-verdict">
                <div className="preview-verdict-top">
                  <span className={`chip ${scenario.chipClass}`}>
                    <scenario.Icon size={12} />
                    {scenario.verdict}
                  </span>
                  <span className="preview-verdict-action">{scenario.action}</span>
                </div>
                <p className="preview-verdict-note">{scenario.note}</p>
              </div>
            </div>

            <div className="preview-footer">
              <span>Toggle tabs above to inspect adaptive state transitions</span>
              <button type="button" className="preview-footer-link" onClick={onStart}>
                Try Live <ArrowRight size={12} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Tech Strip ─────────────────────────────────────── */}
      <div className="tech-strip">
        <div className="tech-strip-inner">
          <span className="tech-strip-label">Powered by</span>
          <div className="tech-strip-items">
            {TECH.map((t) => (
              <div key={t.label} className="hero-tech-badge">
                <t.icon size={13} strokeWidth={1.8} color="var(--blue-bright)" />
                {t.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── How It Works ───────────────────────────────────── */}
      <section id="how-it-works" className="landing-section">
        <div className="section-head">
          <div className="section-kicker">
            <Layers size={13} /> How It Works
          </div>
          <h2>From cohort signals to verified depth in three stages.</h2>
          <p>
            No generic question bank. Every session is dynamically assembled from what the candidate
            actually passed, retried, or skipped.
          </p>
        </div>

        <div className="workflow-grid">
          {WORKFLOW_STEPS.map((step) => (
            <div key={step.num} className="workflow-card">
              <div className="workflow-top">
                <span className="workflow-step-num">STEP {step.num}</span>
                <div className="workflow-icon">
                  <step.icon size={18} strokeWidth={1.7} />
                </div>
              </div>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
              <div className="workflow-detail">{step.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Curriculum Explorer ────────────────────────────── */}
      <section id="curriculum" className="landing-section" style={{ paddingTop: 24 }}>
        <div className="section-head">
          <div className="section-kicker">
            <BookOpen size={13} /> Curriculum Coverage
          </div>
          <h2>Grounded in all 8 modules of the 31-day AI Cohort.</h2>
          <p>
            Select any module to preview the mission days and core engineering tools the interviewer
            probes against.
          </p>
        </div>

        <div className="curriculum-shell">
          <div className="module-list" role="tablist" aria-label="AI Cohort modules">
            {MODULES.map((mod, idx) => (
              <button
                key={mod.n}
                type="button"
                role="tab"
                aria-selected={activeModuleIdx === idx}
                className={`module-btn ${activeModuleIdx === idx ? 'active' : ''}`}
                onClick={() => setActiveModuleIdx(idx)}
              >
                <div className="module-btn-meta">
                  <span>Module {mod.n}</span>
                  <span>{mod.range}</span>
                </div>
                <div className="module-btn-title">{mod.title}</div>
              </button>
            ))}
          </div>

          <div className="module-detail-card" key={activeModule.n}>
            <div className="module-detail-head">
              <div>
                <span className="chip chip-blue">
                  Module {activeModule.n} · {activeModule.range}
                </span>
                <h3>{activeModule.title}</h3>
              </div>
            </div>

            <p className="module-detail-desc">{activeModule.desc}</p>

            <div className="module-days-list">
              {activeModule.days.map((d) => (
                <div key={d.day} className="module-day-row">
                  <span className="module-day-badge">Day {d.day}</span>
                  <span>{d.title}</span>
                </div>
              ))}
            </div>

            <div className="module-tools-row">
              {activeModule.tools.map((tool) => (
                <span key={tool} className="chip">
                  {tool}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Capabilities Bento Grid ────────────────────────── */}
      <section id="capabilities" className="landing-section" style={{ paddingTop: 24 }}>
        <div className="section-head centered">
          <div className="section-kicker" style={{ justifyContent: 'center' }}>
            <Sparkles size={13} /> Engineering Highlights
          </div>
          <h2>Built for real technical signal, not polite small talk.</h2>
          <p>
            State-machine discipline on the backend paired with a crisp, distraction-free interview
            workspace on the frontend.
          </p>
        </div>

        <div className="bento-grid">
          {FEATURES.map((f) => (
            <div key={f.title} className={`feature-card ${f.wide ? 'wide' : ''}`}>
              <div className={`feature-icon ${f.tone}`}>
                <f.icon size={19} strokeWidth={1.8} />
              </div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Bottom CTA ─────────────────────────────────────── */}
      <section className="landing-section" style={{ paddingTop: 12, paddingBottom: 72 }}>
        <div className="cta-banner">
          <h2>Ready to test the interviewer?</h2>
          <p>
            Pick any of the 20 Vicodathon candidate profiles and run an adaptive technical interview
            in seconds.
          </p>
          <button className="btn-primary hero-cta" onClick={onStart}>
            Browse 20 Candidates
            <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div>
            Built by <strong>Team BitForge</strong> · Vicodathon 2026
          </div>
          <div>Gemini 2.5 Flash · Groq · FastAPI · Breeth Memory · React + Vite</div>
        </div>
      </footer>
    </div>
  );
}

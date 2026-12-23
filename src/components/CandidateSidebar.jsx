import React from 'react';
import {
  Target,
  CheckCircle2,
  Activity,
  Clock,
  XCircle,
  AlertTriangle,
  MinusCircle,
  HelpCircle,
  Flame,
  X,
} from 'lucide-react';

function CircularProgress({ value, max, color = 'var(--blue)', size = 50, stroke = 3.5 }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? Math.min(value / max, 1) : 0;
  const offset = circumference * (1 - pct);

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--bg-elevated)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.7s var(--ease-out)' }}
      />
    </svg>
  );
}

function StatRing({ value, max, label, color }) {
  return (
    <div className="ring-item">
      <div className="ring-wrap">
        <CircularProgress value={value} max={max} color={color} />
        <div className="ring-val">{value}</div>
      </div>
      <span className="ring-lbl">{label}</span>
    </div>
  );
}

function getResultJudgment(result) {
  if (!result) return null;
  if (typeof result === 'string') return result;
  return result.judgment;
}

function getJudgmentDisplay(judgment) {
  switch (judgment) {
    case 'strong':
    case 'on_topic_strong':
      return { label: 'Strong', chipClass: 'chip-green', Icon: CheckCircle2, color: 'var(--green)' };
    case 'adequate':
      return { label: 'Adequate', chipClass: 'chip-green', Icon: CheckCircle2, color: 'var(--green)' };
    case 'vague':
    case 'on_topic_vague':
      return { label: 'Needs Depth', chipClass: 'chip-amber', Icon: AlertTriangle, color: 'var(--amber)' };
    case 'insufficient':
    case 'too_brief':
      return { label: 'Insufficient', chipClass: 'chip-red', Icon: MinusCircle, color: 'var(--red)' };
    case 'off_topic':
      return { label: 'Off-Topic', chipClass: 'chip-red', Icon: XCircle, color: 'var(--red)' };
    case 'wrong':
      return { label: 'Incorrect', chipClass: 'chip-red', Icon: XCircle, color: 'var(--red)' };
    case 'skipped':
      return { label: 'Skipped', chipClass: 'chip-red', Icon: MinusCircle, color: 'var(--red)' };
    default:
      return { label: 'Pending', chipClass: 'chip-muted', Icon: HelpCircle, color: 'var(--text-3)' };
  }
}

function missionStatusLabel(td) {
  if (td.skipped) return { text: 'Skipped in cohort', color: 'var(--red)' };
  if (td.passed === false) return { text: 'Not passed in cohort', color: 'var(--red)' };
  if ((td.attempts ?? 1) >= 3) return { text: `Passed in ${td.attempts} attempts`, color: 'var(--amber)' };
  if (td.attempts === 1) return { text: '1st try pass', color: 'var(--green)' };
  return { text: `Passed (${td.attempts ?? 1}x)`, color: 'var(--text-3)' };
}

export default function CandidateSidebar({
  candidate,
  targetDays,
  questionsAsked,
  daysCovered,
  topicResults = {},
  currentTopicIdx = 0,
  isComplete = false,
  isOpen = false,
  onClose,
}) {
  if (!candidate) return null;
  const { member, missions, signals } = candidate;
  const initials = member.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2);

  const totalMissions = missions.length;
  const passedMissions = missions.filter((m) => m.passed).length;
  const firstTryMissions = missions.filter((m) => m.passed && (m.attempts ?? 1) === 1).length;
  const gapMissions = missions.filter((m) => m.skipped || m.passed === false).length;

  const questionsShown = questionsAsked ?? 0;
  const daysShown = daysCovered?.size ?? 0;
  const daysGoal = Math.max(1, Math.min(targetDays.length || 4, 4));
  const reviewedShown = Object.keys(topicResults).length;

  const resultValues = Object.values(topicResults);
  const strongCount = resultValues.filter((r) =>
    ['strong', 'adequate', 'on_topic_strong'].includes(getResultJudgment(r))
  ).length;
  const weakCount = resultValues.filter((r) =>
    ['vague', 'on_topic_vague'].includes(getResultJudgment(r))
  ).length;
  const failCount = resultValues.filter((r) =>
    ['off_topic', 'wrong', 'skipped', 'too_brief', 'insufficient'].includes(getResultJudgment(r))
  ).length;

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar-panel ${isOpen ? 'open' : ''}`} aria-label="Candidate details">
        {/* Profile */}
        <div className="sidebar-section">
          <div className="sidebar-section-head">
            <span className="section-label">Candidate Profile</span>
            {onClose && (
              <button
                type="button"
                className="icon-btn mobile-sidebar-toggle"
                onClick={onClose}
                aria-label="Close panel"
                style={{ width: 28, height: 28 }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="sidebar-profile-row">
            <div className="avatar-user" style={{ width: 42, height: 42, fontSize: 13 }}>
              {initials}
            </div>
            <div className="sidebar-profile-info">
              <h3>{member.name}</h3>
              <p className="sidebar-profile-role">{member.jobRole}</p>
              <div className="sidebar-profile-meta">
                <span>
                  <Clock size={10} /> {member.yearsExperience} yr
                </span>
                <span style={{ opacity: 0.4 }}>·</span>
                <span style={{ color: 'var(--amber)' }}>
                  <Flame size={10} /> {signals?.commitDays ?? 0}d
                </span>
              </div>
            </div>
          </div>

          <div className="rings-row">
            <StatRing value={passedMissions} max={totalMissions || 1} label="Passed" color="var(--green)" />
            <StatRing value={firstTryMissions} max={totalMissions || 1} label="1st Try" color="var(--blue-bright)" />
            <StatRing value={gapMissions} max={totalMissions || 1} label="Gaps" color={gapMissions > 0 ? 'var(--amber)' : 'var(--text-3)'} />
          </div>
        </div>

        {/* Live Session */}
        <div className="sidebar-section">
          <div className="sidebar-section-head">
            <span className="sidebar-section-title">
              <Activity size={12} color="var(--blue-bright)" />
              <span className="section-label">Session Progress</span>
            </span>
            <span className="mono" style={{ color: 'var(--text-3)', fontSize: 11 }}>
              {isComplete ? 'Done' : 'Active'}
            </span>
          </div>

          {[
            { label: 'Questions Asked', val: questionsShown, max: 8 },
            { label: 'Days Verified', val: daysShown, max: daysGoal },
            { label: 'Topics Graded', val: reviewedShown, max: Math.max(1, targetDays.length || 4) },
          ].map((item) => {
            const pct = Math.min(100, (item.val / item.max) * 100);
            const done = item.val >= item.max;
            return (
              <div key={item.label} className="metric-row">
                <div className="metric-row-head">
                  <span>{item.label}</span>
                  <span className="metric-row-val" style={{ color: done ? 'var(--green)' : 'var(--text-1)' }}>
                    {item.val}/{item.max}
                  </span>
                </div>
                <div className="progress-track">
                  <div className={`progress-fill ${done ? 'green' : ''}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Topics Agenda */}
        <div className="sidebar-section-grow">
          <div className="sidebar-section-head">
            <span className="sidebar-section-title">
              <Target size={12} color="var(--blue-bright)" />
              <span className="section-label">Interview Agenda</span>
            </span>
            <span className="chip chip-muted" style={{ padding: '2px 8px', fontSize: 10.5 }}>
              {targetDays.length} topics
            </span>
          </div>

          <div className="topic-list">
            {targetDays.map((td, idx) => {
              const interviewResult = topicResults[String(td.day)] || topicResults[td.day];
              const judgmentKey = getResultJudgment(interviewResult);
              const judgmentInfo = getJudgmentDisplay(judgmentKey);
              const isActive = idx === currentTopicIdx && !isComplete;
              const cohortStatus = missionStatusLabel(td);

              return (
                <div key={td.day} className={`topic-card ${isActive ? 'active' : ''}`}>
                  <div className="topic-card-top">
                    <span className="topic-day">
                      {isActive && <span className="status-dot loading" style={{ width: 6, height: 6 }} />}
                      Day {td.day}
                    </span>
                    <span className={`chip ${judgmentInfo.chipClass}`} style={{ fontSize: 10, padding: '2px 8px' }}>
                      <judgmentInfo.Icon size={10} />
                      {interviewResult?.verdict_label || judgmentInfo.label}
                    </span>
                  </div>

                  <div className="topic-title">{td.title}</div>

                  {td.probe_reason && <div className="topic-reason">{td.probe_reason}</div>}

                  <span className="topic-cohort-status" style={{ color: cohortStatus.color }}>
                    {cohortStatus.text}
                  </span>

                  {interviewResult?.reasoning && (
                    <div className="topic-reasoning">{interviewResult.reasoning}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Score Breakdown */}
        {resultValues.length > 0 && (
          <div className="score-summary">
            <span className="section-label" style={{ display: 'block', marginBottom: 10 }}>
              Live Verdict Mix
            </span>
            <div className="score-legend">
              <div className="score-legend-item">
                <span className="score-legend-val">
                  <span className="score-dot green" /> {strongCount}
                </span>
                <span className="score-legend-lbl">Strong</span>
              </div>
              <div className="score-legend-item">
                <span className="score-legend-val">
                  <span className="score-dot amber" /> {weakCount}
                </span>
                <span className="score-legend-lbl">Depth</span>
              </div>
              <div className="score-legend-item">
                <span className="score-legend-val">
                  <span className="score-dot red" /> {failCount}
                </span>
                <span className="score-legend-lbl">Gap</span>
              </div>
            </div>
            <div className="score-bar">
              {strongCount > 0 && <div style={{ flex: strongCount, background: 'var(--green)' }} />}
              {weakCount > 0 && <div style={{ flex: weakCount, background: 'var(--amber)' }} />}
              {failCount > 0 && <div style={{ flex: failCount, background: 'var(--red)' }} />}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

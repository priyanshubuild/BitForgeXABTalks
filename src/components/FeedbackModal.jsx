import React, { useEffect, useState, useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Copy,
  RefreshCw,
  X,
  Download,
  Check,
  XCircle,
} from 'lucide-react';

function getJudgmentKey(result) {
  if (!result) return '';
  return typeof result === 'string' ? result : result.judgment || '';
}

export default function FeedbackModal({
  feedback,
  candidate,
  topicResults = {},
  targetDays = [],
  questionsAsked = 0,
  daysCovered,
  onRestart,
  onClose,
}) {
  const [toast, setToast] = useState('');

  const stats = useMemo(() => {
    const entries = Object.values(topicResults);
    const strong = entries.filter((r) =>
      ['strong', 'adequate', 'on_topic_strong'].includes(getJudgmentKey(r))
    ).length;
    const depth = entries.filter((r) =>
      ['vague', 'on_topic_vague'].includes(getJudgmentKey(r))
    ).length;
    const gaps = entries.filter((r) =>
      ['off_topic', 'wrong', 'skipped', 'too_brief', 'insufficient'].includes(getJudgmentKey(r))
    ).length;
    return {
      strong,
      depth,
      gaps,
      days: daysCovered?.size ?? entries.length,
    };
  }, [topicResults, daysCovered]);

  useEffect(() => {
    if (stats.strong > 0 && stats.strong >= stats.gaps) {
      try {
        confetti({
          particleCount: 55,
          spread: 72,
          origin: { y: 0.6 },
          colors: ['#3b82f6', '#6366f1', '#34d399', '#ffffff'],
        });
      } catch {
        /* noop */
      }
    }
  }, [stats.strong, stats.gaps]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  if (!feedback) return null;

  const buildMarkdown = () => `# Interview Evaluation — ${candidate?.member?.name}
**Role:** ${candidate?.member?.jobRole}
**Experience:** ${candidate?.member?.yearsExperience} years
**Education:** ${candidate?.member?.education}
**Questions Asked:** ${questionsAsked} · **Days Verified:** ${stats.days}

---

## Summary
${feedback.summary}

## Strengths
${(feedback.strengths || []).map((s) => `- ${s}`).join('\n')}

## Areas for Growth
${(feedback.gaps || []).map((g) => `- ${g}`).join('\n')}

## Next Steps
${(feedback.next || []).map((n) => `- ${n}`).join('\n')}
`;

  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdown());
      setToast('Report copied as Markdown');
    } catch {
      setToast('Could not copy — please try again');
    }
  };

  const downloadMarkdown = () => {
    try {
      const slug = (candidate?.member?.name || 'candidate').toLowerCase().replace(/\s+/g, '-');
      const blob = new Blob([buildMarkdown()], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `interview-report-${slug}.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setToast('Downloaded Markdown report');
    } catch {
      setToast('Download failed');
    }
  };

  const Section = ({ icon: Icon, title, color, items }) => (
    <div className="feedback-section-card">
      <div className="feedback-section-head">
        <Icon size={15} color={color} strokeWidth={2} />
        <span className="title">{title}</span>
        <span className="count">{items.length}</span>
      </div>
      <ul className="feedback-list">
        {items.map((item, i) => (
          <li key={i}>
            <span className="feedback-list-dot" style={{ background: color }} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const testedTopics = targetDays.filter(
    (td) => topicResults[String(td.day)] || topicResults[td.day]
  );

  return (
    <>
      <div className="modal-overlay" onClick={onClose} role="presentation">
        <div
          className="modal-box glass-heavy"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="feedback-title"
          aria-modal="true"
        >
          <div className="feedback-header">
            <div>
              <h2 id="feedback-title">Evaluation Report</h2>
              <p>
                {candidate?.member?.name} · {candidate?.member?.jobRole}
              </p>
            </div>
            <button className="icon-btn" onClick={onClose} aria-label="Close report">
              <X size={16} />
            </button>
          </div>

          <div className="feedback-body">
            <div className="feedback-scorecard">
              <div className="feedback-metric">
                <div className="feedback-metric-val green">{stats.strong}</div>
                <div className="feedback-metric-lbl">Strong / Adequate</div>
              </div>
              <div className="feedback-metric">
                <div className="feedback-metric-val amber">{stats.depth}</div>
                <div className="feedback-metric-lbl">Needs Depth</div>
              </div>
              <div className="feedback-metric">
                <div className="feedback-metric-val red">{stats.gaps}</div>
                <div className="feedback-metric-lbl">Gap / Off-Topic</div>
              </div>
              <div className="feedback-metric">
                <div className="feedback-metric-val">{stats.days}</div>
                <div className="feedback-metric-lbl">Days Verified</div>
              </div>
            </div>

            <div className="feedback-summary-card">
              <p className="section-label">Executive Summary</p>
              <p>{feedback.summary}</p>
            </div>

            {testedTopics.length > 0 && (
              <div className="feedback-topic-strip">
                {testedTopics.map((td) => {
                  const res = topicResults[String(td.day)] || topicResults[td.day];
                  const key = getJudgmentKey(res);
                  const isGood = ['strong', 'adequate', 'on_topic_strong'].includes(key);
                  const isWarn = ['vague', 'on_topic_vague'].includes(key);
                  const Icon = isGood ? CheckCircle2 : isWarn ? AlertTriangle : XCircle;
                  const cls = isGood ? 'chip-green' : isWarn ? 'chip-amber' : 'chip-red';
                  return (
                    <span key={td.day} className={`chip ${cls}`}>
                      <Icon size={11} />
                      Day {td.day}: {res?.verdict_label || key.replace(/_/g, ' ')}
                    </span>
                  );
                })}
              </div>
            )}

            <div className="feedback-grid">
              <Section
                icon={CheckCircle2}
                title="Strengths"
                color="var(--green)"
                items={feedback.strengths || []}
              />
              <Section
                icon={AlertTriangle}
                title="Areas for Growth"
                color="var(--amber)"
                items={feedback.gaps || []}
              />
            </div>

            <Section
              icon={ArrowRight}
              title="Recommended Next Steps"
              color="var(--blue-bright)"
              items={feedback.next || []}
            />
          </div>

          <div className="feedback-footer">
            <div className="feedback-footer-actions">
              <button className="btn-ghost" onClick={copyMarkdown}>
                <Copy size={14} /> Copy Markdown
              </button>
              <button className="btn-ghost" onClick={downloadMarkdown}>
                <Download size={14} /> Download .md
              </button>
            </div>
            <button className="btn-primary" onClick={onRestart}>
              <RefreshCw size={14} /> New Interview
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast" role="status">
          <Check size={14} color="var(--green)" />
          {toast}
        </div>
      )}
    </>
  );
}

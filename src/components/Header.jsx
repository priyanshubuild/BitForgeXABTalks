import React, { useState } from 'react';
import {
  BrainCircuit,
  RefreshCw,
  Sun,
  Moon,
  ArrowLeft,
  PanelLeft,
  Copy,
  Check,
} from 'lucide-react';

export default function Header({
  candidate,
  onBack,
  onResetSession,
  isBackendOnline,
  isAiEnabled,
  sessionId,
  theme,
  setTheme,
  onToggleSidebar,
}) {
  const [copied, setCopied] = useState(false);
  const name = candidate?.member?.name || 'Candidate';
  const role = candidate?.member?.jobRole || '';

  const statusLabel = isBackendOnline
    ? isAiEnabled
      ? 'Live AI'
      : 'Backend Only'
    : 'Simulation';
  const statusClass = isBackendOnline
    ? isAiEnabled
      ? 'online'
      : 'warning'
    : 'offline';
  const statusColor = isBackendOnline
    ? isAiEnabled
      ? 'var(--green)'
      : 'var(--amber)'
    : 'var(--text-3)';

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(sessionId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* noop */
    }
  };

  return (
    <header className="app-header">
      <div className="app-header-left">
        <button
          className="icon-btn"
          onClick={onBack}
          title="Back to candidates"
          aria-label="Back to candidates"
        >
          <ArrowLeft size={16} />
        </button>

        <button
          className="icon-btn mobile-sidebar-toggle"
          onClick={onToggleSidebar}
          title="Toggle candidate panel"
          aria-label="Toggle candidate panel"
        >
          <PanelLeft size={16} />
        </button>

        <div className="app-header-logo">
          <BrainCircuit size={16} strokeWidth={2} />
        </div>

        <div className="app-header-copy">
          <div className="app-header-title">AI Interview Agent</div>
          <p className="app-header-sub">
            Evaluating <strong>{name}</strong>
            {role ? ` · ${role}` : ''}
          </p>
        </div>
      </div>

      <div className="app-header-right">
        <div
          className="status-pill"
          title={
            isBackendOnline
              ? isAiEnabled
                ? 'Connected to backend with live LLM evaluation'
                : 'Connected to backend without live LLM API key'
              : 'Running local client-side simulation fallback'
          }
        >
          <span className={`status-dot ${statusClass}`} />
          <span className="status-label-text" style={{ color: statusColor }}>
            {statusLabel}
          </span>
        </div>

        <button
          type="button"
          className="session-id-btn"
          onClick={handleCopyId}
          title="Copy full session ID"
          aria-label="Copy session ID"
        >
          {copied ? <Check size={11} color="var(--green)" /> : <Copy size={11} />}
          {sessionId.slice(0, 10)}
        </button>

        <button
          className="icon-btn"
          onClick={onResetSession}
          title="Restart interview"
          aria-label="Restart interview"
        >
          <RefreshCw size={15} />
        </button>

        <button
          className="icon-btn"
          onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          title="Toggle theme"
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>
      </div>
    </header>
  );
}

import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Send, Bot, Award, Lightbulb, Copy, Check, CheckCircle2 } from 'lucide-react';

const MD_COMPONENTS = {
  p: ({ children }) => <p className="md-p">{children}</p>,
  strong: ({ children }) => <strong className="md-strong">{children}</strong>,
  em: ({ children }) => <em className="md-em">{children}</em>,
  pre: ({ children }) => <pre className="md-pre">{children}</pre>,
  code: ({ className, children }) =>
    className ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="md-code-inline">{children}</code>
    ),
  ul: ({ children }) => <ul className="md-list">{children}</ul>,
  ol: ({ children }) => <ol className="md-list">{children}</ol>,
  blockquote: ({ children }) => <blockquote className="md-blockquote">{children}</blockquote>,
};

function TypewriterText({ text, speed = 10, onDone }) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let idx = 0;
    setDisplayed('');
    setDone(false);

    const iv = setInterval(() => {
      idx += speed;
      if (idx >= text.length) {
        setDisplayed(text);
        setDone(true);
        clearInterval(iv);
        onDoneRef.current?.();
        return;
      }
      setDisplayed(text.slice(0, idx));
    }, 16);

    return () => clearInterval(iv);
  }, [text, speed]);

  return (
    <div>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>
        {displayed}
      </ReactMarkdown>
      {!done && <span className="typing-cursor" />}
    </div>
  );
}

function getTopicHints(topic) {
  if (!topic) return [];
  if (topic.objectives?.length) {
    return topic.objectives.slice(0, 3).map((o) =>
      o.length > 64 ? `${o.slice(0, 61)}…` : o
    );
  }
  const title = (topic.title || '').toLowerCase();
  if (title.includes('embedding')) {
    return ['vector dimensions & cosine similarity', 'chunking strategy impact', 'semantic encoding tradeoffs'];
  }
  if (title.includes('vector') && title.includes('database')) {
    return ['indexing (HNSW vs IVF)', 'metadata pre-filtering', 'scaling & latency'];
  }
  if (title.includes('retrieval') || title.includes('matching')) {
    return ['hybrid BM25 + dense search', 'cross-encoder reranking', 'query routing'];
  }
  if (title.includes('prompt')) {
    return ['few-shot vs zero-shot', 'structured output control', 'hallucination mitigation'];
  }
  if (title.includes('agent') || title.includes('orchestration')) {
    return ['task decomposition', 'inter-agent handoffs', 'retry & error recovery'];
  }
  if (title.includes('docker') || title.includes('kubernetes') || title.includes('deploy')) {
    return ['liveness & readiness probes', 'resource limits', 'CI/CD & rollback'];
  }
  if (title.includes('mcp') || title.includes('protocol')) {
    return ['standardized tool schemas', 'cross-client reusability', 'security boundaries'];
  }
  return ['concrete implementation steps', 'tradeoffs considered', 'failure modes & fixes'];
}

function formatTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function ChatStream({
  messages,
  onSendMessage,
  isLoading,
  candidate,
  isComplete,
  onShowFeedback,
  currentTopic,
}) {
  const [input, setInput] = useState('');
  const [lastAnimated, setLastAnimated] = useState(-1);
  const [copiedIdx, setCopiedIdx] = useState(-1);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, scrollToBottom]);

  useEffect(() => {
    if (!isLoading && !isComplete) {
      inputRef.current?.focus();
    }
  }, [isLoading, isComplete]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [input]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || isLoading || isComplete) return;
    onSendMessage(text);
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleHintClick = (hint) => {
    const clean = hint.replace(/…$/, '');
    setInput((prev) => {
      const prefix = prev.trim() ? `${prev.trim()} ` : '';
      return `${prefix}Regarding ${clean.toLowerCase()}: `;
    });
    inputRef.current?.focus();
  };

  const handleCopyMessage = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(-1), 1600);
    } catch {
      /* noop */
    }
  };

  const initials =
    candidate?.member?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2) || 'U';
  const hints = getTopicHints(currentTopic);
  const wordCount = input.trim() ? input.trim().split(/\s+/).length : 0;
  const depthClass = wordCount >= 35 ? 'good' : wordCount >= 12 ? 'mid' : '';
  const depthLabel =
    wordCount >= 35 ? 'Good depth' : wordCount >= 12 ? 'Add specifics' : wordCount > 0 ? 'Too brief' : '';
  const aiCount = messages.filter((m) => m.role === 'assistant').length;

  return (
    <main className="chat-panel">
      <div className="chat-topbar">
        <div className="chat-topbar-status">
          <span className={`status-dot ${isLoading ? 'loading' : isComplete ? 'online' : 'online'}`} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {isLoading ? (
              'Evaluating response & selecting next move…'
            ) : isComplete ? (
              <strong>Interview complete — report ready</strong>
            ) : currentTopic ? (
              <>
                Testing <strong>Day {currentTopic.day}</strong> · {currentTopic.title}
              </>
            ) : (
              'Live Interview'
            )}
          </span>
        </div>

        <div className="chat-topbar-right">
          {isComplete && (
            <button className="btn-primary" onClick={onShowFeedback} style={{ padding: '6px 14px', fontSize: 12.5 }}>
              <Award size={13} /> View Report
            </button>
          )}
          <span className="chip chip-muted mono" style={{ padding: '3px 9px', fontSize: 11 }}>
            {aiCount} {aiCount === 1 ? 'turn' : 'turns'}
          </span>
        </div>
      </div>

      <div className="chat-messages">
        <div className="chat-messages-inner">
          {messages.length === 0 && !isLoading && (
            <div className="chat-empty">
              <div className="avatar-ai" style={{ width: 52, height: 52 }}>
                <Bot size={24} />
              </div>
              <p style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-1)' }}>
                Preparing Interview Session
              </p>
              <p style={{ fontSize: 13.5, color: 'var(--text-3)' }}>
                Analyzing {candidate?.member?.name}’s cohort history…
              </p>
            </div>
          )}

          {messages.map((msg, i) => {
            const isAI = msg.role === 'assistant';
            const isLatestAI = isAI && i === messages.length - 1 && i > lastAnimated;

            return (
              <div key={i} className={`msg-row ${isAI ? 'ai' : 'user'} animate-fade-up`}>
                {isAI ? (
                  <div className="avatar-ai">
                    <Bot size={16} strokeWidth={1.9} />
                  </div>
                ) : (
                  <div className="avatar-user">{initials}</div>
                )}

                <div className={isAI ? 'bubble-ai' : 'bubble-user'}>
                  <div className="bubble-meta">
                    <span className="bubble-author">
                      {isAI ? 'AI Interviewer' : candidate?.member?.name || 'Candidate'}
                    </span>
                    <div className="bubble-actions">
                      {msg.timestamp && <span className="bubble-time">{formatTime(msg.timestamp)}</span>}
                      {isAI && (
                        <button
                          type="button"
                          className="bubble-copy-btn"
                          onClick={() => handleCopyMessage(msg.content, i)}
                          title="Copy message"
                          aria-label="Copy message"
                        >
                          {copiedIdx === i ? <Check size={12} color="var(--green)" /> : <Copy size={12} />}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="bubble-content">
                    {isAI ? (
                      isLatestAI ? (
                        <TypewriterText
                          text={msg.content}
                          speed={12}
                          onDone={() => setLastAnimated(i)}
                        />
                      ) : (
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS}>
                          {msg.content}
                        </ReactMarkdown>
                      )
                    ) : (
                      <p style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="msg-row ai animate-fade-in">
              <div className="avatar-ai">
                <Bot size={16} strokeWidth={1.9} />
              </div>
              <div className="bubble-ai" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="wave-bars">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <span style={{ fontSize: 13.5, color: 'var(--text-2)' }}>Evaluating answer…</span>
              </div>
            </div>
          )}

          {isComplete && (
            <div className="completion-banner">
              <div className="completion-banner-copy">
                <CheckCircle2 size={22} color="var(--green)" style={{ flexShrink: 0 }} />
                <div>
                  <h4>Evaluation Complete</h4>
                  <p>Your structured strengths, gaps, and next steps report is ready to inspect.</p>
                </div>
              </div>
              <button className="btn-primary" onClick={onShowFeedback}>
                <Award size={15} /> Open Evaluation Report
              </button>
            </div>
          )}

          <div ref={endRef} />
        </div>
      </div>

      <div className="chat-composer-shell">
        <div className="chat-composer-inner">
          {!isComplete && currentTopic && hints.length > 0 && (
            <div className="pills-strip" aria-label="Suggested points to cover">
              {hints.map((hint, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="hint-pill"
                  onClick={() => handleHintClick(hint)}
                  title="Click to insert this angle into your reply"
                >
                  <Lightbulb size={11} color="var(--amber)" />
                  <span>{hint}</span>
                </button>
              ))}
            </div>
          )}

          <form className="chat-composer" onSubmit={handleSubmit}>
            <textarea
              ref={inputRef}
              className="textarea-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isComplete
                  ? 'Interview complete — open your report above.'
                  : 'Explain your approach, tools, and tradeoffs…'
              }
              disabled={isComplete || isLoading}
              rows={1}
              aria-label="Your response"
            />
            <button
              type="submit"
              className="btn-primary composer-send-btn"
              disabled={isComplete || isLoading || !input.trim()}
              aria-label="Send message"
            >
              <Send size={15} />
              <span>Send</span>
            </button>
          </form>

          <div className="composer-meta">
            <span>Enter to send · Shift+Enter for new line</span>
            {wordCount > 0 && (
              <span className={`composer-depth ${depthClass}`}>
                {wordCount} words{depthLabel ? ` · ${depthLabel}` : ''}
              </span>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

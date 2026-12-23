import React, { useState, useEffect, useRef } from 'react';
import LandingPage from './components/LandingPage';
import CandidateSelect from './components/CandidateSelect';
import Header from './components/Header';
import CandidateSidebar from './components/CandidateSidebar';
import ChatStream from './components/ChatStream';
import FeedbackModal from './components/FeedbackModal';
import { ALL_CANDIDATES } from './data/candidates';

const createSessionId = () =>
  globalThis.crypto?.randomUUID?.() ?? `sess-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const configuredBackendUrl = import.meta.env.VITE_BACKEND_URL?.trim().replace(/\/$/, '');
const BACKEND_URL = configuredBackendUrl || (import.meta.env.DEV ? 'http://localhost:8001' : '');

export default function App() {
  const [page, setPage] = useState('landing');
  const [theme, setTheme] = useState('dark');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [activeCandidate, setActiveCandidate] = useState(null);
  const [sessionId, setSessionId] = useState(createSessionId);
  const activeSessionRef = useRef(sessionId);
  const [backendUrl] = useState(BACKEND_URL);
  const [isBackendOnline, setIsBackendOnline] = useState(false);
  const [isAiEnabled, setIsAiEnabled] = useState(false);
  const [messages, setMessages] = useState([]);
  const [targetDays, setTargetDays] = useState([]);
  const [questionsAsked, setQuestionsAsked] = useState(0);
  const [daysCovered, setDaysCovered] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const [topicResults, setTopicResults] = useState({});
  const [currentTopicIdx, setCurrentTopicIdx] = useState(0);
  const [offlineTopicAttempts, setOfflineTopicAttempts] = useState(0);

  const applySessionSnapshot = (data) => {
    if (data.target_days?.length) setTargetDays(data.target_days);
    if (data.questions_asked != null) setQuestionsAsked(data.questions_asked);
    if (data.days_covered) setDaysCovered(new Set(data.days_covered));
    if (data.topic_results) setTopicResults(data.topic_results);
    if (data.current_topic_idx != null) setCurrentTopicIdx(data.current_topic_idx);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#09090b' : '#fafafa');
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const r = await fetch(`${backendUrl}/api/health`);
        if (cancelled) return;
        setIsBackendOnline(r.ok);
        if (r.ok) {
          const data = await r.json();
          setIsAiEnabled(!!data.ai_enabled);
        } else {
          setIsAiEnabled(false);
        }
      } catch {
        if (!cancelled) {
          setIsBackendOnline(false);
          setIsAiEnabled(false);
        }
      }
    };
    check();
    const iv = setInterval(check, 15000);
    return () => {
      cancelled = true;
      clearInterval(iv);
    };
  }, [backendUrl]);

  const initSession = async (candidateObj, sid) => {
    activeSessionRef.current = sid;
    setIsLoading(true);
    setIsComplete(false);
    setFeedback(null);
    setShowFeedback(false);
    setQuestionsAsked(0);
    setMessages([]);
    setTopicResults({});
    setCurrentTopicIdx(0);
    setOfflineTopicAttempts(0);
    setTargetDays([]);
    setDaysCovered(new Set());
    setSidebarOpen(false);

    if (isBackendOnline) {
      try {
        const res = await fetch(`${backendUrl}/api/interview`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: sid, candidate: candidateObj }),
        });
        if (!res.ok) throw new Error(`Backend returned ${res.status}`);
        const data = await res.json();
        if (typeof data.reply !== 'string') throw new Error('Invalid backend interview response');
        if (activeSessionRef.current !== sid) return;
        setMessages([{ role: 'assistant', content: data.reply, timestamp: Date.now() }]);
        applySessionSnapshot(data);
        setIsLoading(false);
        return;
      } catch (e) {
        console.warn('Backend init failed, using simulation', e);
      }
    }

    const missions = candidateObj.missions || [];
    const gaps = missions.filter((m) => m.skipped || m.passed === false).slice(0, 2);
    const depth = missions.filter((m) => m.passed && (m.attempts ?? 1) >= 3).slice(0, 2);
    const rest = missions
      .filter((m) => m.passed && !gaps.includes(m) && !depth.includes(m))
      .slice(0, 2);
    const combined = [...gaps, ...depth, ...rest].slice(0, 5);
    const formatted = combined.map((m) => ({
      day: m.day,
      title: m.title,
      tools: [],
      objectives: [],
      passed: !!m.passed,
      skipped: !!m.skipped,
      attempts: m.attempts || 1,
      probe_reason: m.skipped
        ? 'Gap probe — skipped in cohort'
        : m.passed === false
          ? 'Gap probe — not passed'
          : `Review — ${m.attempts || 1} attempt(s)`,
    }));

    setTargetDays(formatted);
    setDaysCovered(new Set());
    setQuestionsAsked(1);

    setTimeout(() => {
      if (activeSessionRef.current !== sid) return;
      const firstDay = formatted[0] ?? { day: 7, title: 'Embeddings Explained' };
      setMessages([
        {
          role: 'assistant',
          content: `Welcome, ${candidateObj.member.name}! I'm your AI interviewer for today's technical evaluation.\n\n*Running in offline simulation mode — connect the backend for full AI-powered evaluation.*\n\nWe'll work through your AI Cohort journey — verifying what you built, understood, and where there's room to grow.\n\nLet's start with **Day ${firstDay.day} — ${firstDay.title}**:\n\nWalk me through how you approached this topic. What was your implementation strategy, and what tradeoffs did you consider?`,
          timestamp: Date.now(),
        },
      ]);
      setIsLoading(false);
    }, 450);
  };

  const handleSelectCandidate = (candidate) => {
    setActiveCandidate(candidate);
    const sid = createSessionId();
    setSessionId(sid);
    setPage('interview');
    initSession(candidate, sid);
  };

  const handleResetSession = () => {
    if (!activeCandidate) return;
    const sid = createSessionId();
    setSessionId(sid);
    initSession(activeCandidate, sid);
  };

  const evaluateAnswerLocally = (text, dayTitle) => {
    const lower = text.trim().toLowerCase();
    const wordCount = text.trim().split(/\s+/).length;

    const skipPhrases = [
      'skip',
      "i don't know",
      'i dont know',
      'no idea',
      'pass',
      'not sure',
      "don't know",
      'dont know',
      'no clue',
      'idk',
      "can't answer",
      'cant answer',
    ];
    for (const phrase of skipPhrases) {
      if (lower.includes(phrase)) return 'skipped';
    }

    if (wordCount < 8) return 'too_brief';

    const titleWords = (dayTitle || '').match(/[a-zA-Z]{4,}/g) || [];
    const titleKeywords = titleWords.map((w) => w.toLowerCase()).filter((w) => w !== 'and');
    if (titleKeywords.length > 0) {
      const hits = titleKeywords.filter((kw) => lower.includes(kw)).length;
      if (hits === 0 && wordCount < 40) return 'off_topic';
    }

    if (wordCount < 25) return 'vague';
    return 'adequate';
  };

  const handleSendMessage = async (text) => {
    const sid = sessionId;
    const updated = [...messages, { role: 'user', content: text, timestamp: Date.now() }];
    setMessages(updated);
    setIsLoading(true);

    if (isBackendOnline) {
      try {
        const res = await fetch(`${backendUrl}/api/interview`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: sid, message: text }),
        });
        if (!res.ok) throw new Error(`Backend returned ${res.status}`);
        const data = await res.json();
        if (typeof data.reply !== 'string') throw new Error('Invalid backend interview response');
        if (activeSessionRef.current !== sid) return;
        setMessages([...updated, { role: 'assistant', content: data.reply, timestamp: Date.now() }]);
        applySessionSnapshot(data);

        if (data.done) {
          setIsComplete(true);
          setFeedback(data.feedback);
          setShowFeedback(true);
        }
        setIsLoading(false);
        return;
      } catch (e) {
        console.warn('Backend turn failed, using simulation', e);
      }
    }

    setTimeout(() => {
      if (activeSessionRef.current !== sid) return;
      const nextTurn = questionsAsked + 1;
      setQuestionsAsked(nextTurn);
      const curDay = targetDays[currentTopicIdx] || targetDays[0];
      const updatedDaysCovered = new Set(daysCovered);
      if (curDay) {
        updatedDaysCovered.add(curDay.day);
        setDaysCovered(updatedDaysCovered);
      }

      const judgment = evaluateAnswerLocally(text, curDay?.title || 'general AI');
      const weakJudgment = ['skipped', 'too_brief', 'off_topic', 'vague'].includes(judgment);
      const attemptsAfterAnswer = offlineTopicAttempts + 1;
      const retryCapReached = weakJudgment && attemptsAfterAnswer >= 2;
      const shouldAdvance = !weakJudgment || retryCapReached;
      const nextIdx = shouldAdvance
        ? Math.min(currentTopicIdx + 1, Math.max(0, targetDays.length - 1))
        : currentTopicIdx;
      const questionDay = targetDays[nextIdx] || curDay;
      setCurrentTopicIdx(nextIdx);
      setOfflineTopicAttempts(shouldAdvance ? 0 : attemptsAfterAnswer);

      const updatedResults = { ...topicResults };
      if (curDay) {
        updatedResults[curDay.day] = judgment;
        setTopicResults(updatedResults);
      }

      if (nextTurn >= 8 && updatedDaysCovered.size >= 4) {
        const weakCount = Object.values(updatedResults).filter((j) =>
          ['skipped', 'too_brief', 'off_topic'].includes(j)
        ).length;
        const totalCount = Object.values(updatedResults).length;

        const closingMsg =
          weakCount > totalCount * 0.5
            ? `That concludes our session, ${activeCandidate.member.name}. I noted significant gaps — ${weakCount} of your ${totalCount} responses were insufficient or off-topic. Review these curriculum topics before a full assessment.\n\n*Note: Offline simulation mode. Start the backend for live AI evaluation.*`
            : `That concludes our session. Thank you, ${activeCandidate.member.name}. Your responses demonstrated ${weakCount === 0 ? 'solid' : 'mixed'} engagement across the curriculum.\n\n*Note: Offline simulation mode. Start the backend for live AI evaluation.*`;

        const mockFb = {
          summary:
            weakCount > totalCount * 0.5
              ? `${activeCandidate.member.name} struggled with most topics (${weakCount} of ${totalCount} responses were insufficient). Note: offline simulation mode.`
              : `${activeCandidate.member.name} participated across multiple curriculum areas with ${weakCount === 0 ? 'consistently adequate' : 'mixed'} depth. Note: offline simulation mode.`,
          strengths:
            weakCount > totalCount * 0.5
              ? ['Completed the full interview session.', 'Attempted all assigned topics.']
              : ['Engaged across multiple curriculum topic areas.', 'Covered both core and advanced cohort days.'],
          gaps:
            weakCount > totalCount * 0.5
              ? [
                  `${weakCount} responses were too brief, off-topic, or skipped.`,
                  'Technical depth was limited across several topics.',
                  'Core curriculum concepts need hands-on reinforcement.',
                ]
              : [
                  'Backend unreachable — live LLM grading was unavailable.',
                  'Answer depth could not be deeply verified in offline mode.',
                ],
          next: [
            'Run the FastAPI backend with Gemini/Groq configured for live evaluation.',
            'Revisit skipped or retried missions with a working implementation.',
          ],
        };

        setMessages([...updated, { role: 'assistant', content: closingMsg, timestamp: Date.now() }]);
        setIsComplete(true);
        setFeedback(mockFb);
        setShowFeedback(true);
      } else {
        let responsePrefix = '';
        switch (judgment) {
          case 'skipped':
            responsePrefix = retryCapReached
              ? `You indicated you're unsure about this topic. It is recorded as a **gap**, so we'll move on.\n\n`
              : `**Verdict: Insufficient** — please stay with **${curDay?.title || 'this topic'}** and try again with a concrete explanation.\n\n`;
            break;
          case 'too_brief':
            responsePrefix = retryCapReached
              ? `That answer was too brief to evaluate meaningfully, so it is marked **insufficient** and we'll move on.\n\n`
              : `**Verdict: Insufficient** — that answer is too brief to evaluate. Please include concrete implementation details.\n\n`;
            break;
          case 'off_topic':
            responsePrefix = retryCapReached
              ? `Your answer did not address **${curDay?.title || 'the topic'}**, so it is recorded as **off-topic** and we'll move on.\n\n`
              : `**Verdict: Off-Topic** — the response does not address **${curDay?.title || 'the topic'}**. Please refocus on the original question.\n\n`;
            break;
          case 'vague':
            responsePrefix = retryCapReached
              ? `Your answer needs more depth. This is recorded as a **gap**, so we'll move on.\n\n`
              : `**Verdict: Needs depth** — stay on **${curDay?.title || 'this topic'}** and add concrete tools, steps, and tradeoffs.\n\n`;
            break;
          default:
            responsePrefix = '';
        }

        const question =
          shouldAdvance && nextIdx > currentTopicIdx
            ? `Moving to **Day ${questionDay?.day ?? 7} (${questionDay?.title ?? 'this topic'})**: explain the core concept, one implementation decision, and a tradeoff you would consider.`
            : `For **Day ${questionDay?.day ?? 7} (${questionDay?.title ?? 'this topic'})**: explain the core concept, the concrete tools or implementation steps you would use, and one tradeoff or failure mode.`;

        setMessages([
          ...updated,
          { role: 'assistant', content: responsePrefix + question, timestamp: Date.now() },
        ]);
      }
      setIsLoading(false);
    }, 550);
  };

  const getCurrentTopic = () => {
    if (!targetDays.length) return null;
    return targetDays[currentTopicIdx] || targetDays[0];
  };

  if (page === 'landing') {
    return <LandingPage onStart={() => setPage('select')} theme={theme} setTheme={setTheme} />;
  }

  if (page === 'select') {
    return (
      <CandidateSelect
        candidates={ALL_CANDIDATES}
        onSelect={handleSelectCandidate}
        onBack={() => setPage('landing')}
        theme={theme}
        setTheme={setTheme}
      />
    );
  }

  return (
    <div className="interview-layout">
      <div className="mesh-bg" />

      <Header
        candidate={activeCandidate}
        onBack={() => setPage('select')}
        onResetSession={handleResetSession}
        isBackendOnline={isBackendOnline}
        isAiEnabled={isAiEnabled}
        sessionId={sessionId}
        theme={theme}
        setTheme={setTheme}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
      />

      <div className="interview-body">
        <CandidateSidebar
          candidate={activeCandidate}
          targetDays={targetDays}
          questionsAsked={questionsAsked}
          daysCovered={daysCovered}
          topicResults={topicResults}
          currentTopicIdx={currentTopicIdx}
          isComplete={isComplete}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <ChatStream
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          candidate={activeCandidate}
          isComplete={isComplete}
          onShowFeedback={() => setShowFeedback(true)}
          currentTopic={getCurrentTopic()}
        />
      </div>

      {showFeedback && (
        <FeedbackModal
          feedback={feedback}
          candidate={activeCandidate}
          topicResults={topicResults}
          targetDays={targetDays}
          questionsAsked={questionsAsked}
          daysCovered={daysCovered}
          onRestart={() => {
            setShowFeedback(false);
            handleResetSession();
          }}
          onClose={() => setShowFeedback(false)}
        />
      )}
    </div>
  );
}

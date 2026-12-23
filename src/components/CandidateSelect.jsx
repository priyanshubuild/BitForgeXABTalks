import React, { useState, useMemo } from 'react';
import {
  Search,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  GraduationCap,
  Clock,
  CheckCircle2,
  SkipForward,
  Users,
  Sun,
  Moon,
  X,
  Flame,
  Award,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
  'linear-gradient(135deg, #0891b2 0%, #2563eb 100%)',
  'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
  'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
  'linear-gradient(135deg, #d97706 0%, #ea580c 100%)',
  'linear-gradient(135deg, #db2777 0%, #7c3aed 100%)',
];

const FILTERS = [
  { id: 'all', label: 'All Candidates' },
  { id: 'gaps', label: 'Has Gaps' },
  { id: 'stars', label: 'First-Try Stars' },
  { id: 'engineering', label: 'Engineering & AI' },
  { id: 'non_eng', label: 'Product / Business' },
];

const isEngineeringRole = (role = '') =>
  /engineer|developer|ai|ml|data|devops|sre|architect|intern|computer|software|backend|frontend|full|cloud|security/i.test(
    role
  );

const getAvatarGradient = (id = '') => {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
};

const getGapCount = (c) =>
  c.missions.filter((m) => m.skipped || m.passed === false).length;

const getPassedCount = (c) =>
  c.missions.filter((m) => m.passed).length;

const getFirstTryCount = (c) =>
  c.missions.filter((m) => m.passed && (m.attempts ?? 1) === 1).length;

const getCompletionPct = (c) =>
  Math.round(((c.signals?.missionsCompleted ?? 0) / 31) * 100);

export default function CandidateSelect({ candidates, onSelect, onBack, theme, setTheme }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('progress');

  const cohortStats = useMemo(() => {
    const total = candidates.length;
    const avgPct = total
      ? Math.round(candidates.reduce((sum, c) => sum + getCompletionPct(c), 0) / total)
      : 0;
    const withGaps = candidates.filter((c) => getGapCount(c) > 0).length;
    const perfect = candidates.filter((c) => (c.signals?.missionsCompleted ?? 0) >= 31).length;
    return { total, avgPct, withGaps, perfect };
  }, [candidates]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = candidates.filter((c) => {
      if (q) {
        const match =
          c.member.name.toLowerCase().includes(q) ||
          c.member.jobRole.toLowerCase().includes(q) ||
          c.member.education.toLowerCase().includes(q) ||
          c.member.id.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (filter === 'gaps') return getGapCount(c) > 0;
      if (filter === 'stars') return (c.signals?.missionsFirstTry ?? 0) >= 18;
      if (filter === 'engineering') return isEngineeringRole(c.member.jobRole);
      if (filter === 'non_eng') return !isEngineeringRole(c.member.jobRole);
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'gaps') return getGapCount(b) - getGapCount(a);
      if (sortBy === 'experience') return (b.member.yearsExperience ?? 0) - (a.member.yearsExperience ?? 0);
      if (sortBy === 'name') return a.member.name.localeCompare(b.member.name);
      return getCompletionPct(b) - getCompletionPct(a);
    });
  }, [candidates, search, filter, sortBy]);

  const handleKeyActivate = (e, candidate) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(candidate);
    }
  };

  return (
    <div className="candidates-page">
      <div className="mesh-bg" />

      <div className="candidates-topbar">
        <div className="candidates-topbar-copy">
          <button className="icon-btn" onClick={onBack} aria-label="Back to home" title="Back to home">
            <ArrowLeft size={16} />
          </button>
          <div className="candidates-topbar-text">
            <h2>Select Candidate</h2>
            <p>Choose a cohort profile to launch an adaptive interview</p>
          </div>
        </div>

        <div className="candidates-topbar-actions">
          <div className="search-wrap">
            <Search size={14} className="search-icon" />
            <input
              className="search-bar"
              placeholder="Search name, role, degree, or ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search candidates"
            />
            {search && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {setTheme && (
            <button
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          )}
        </div>
      </div>

      <div className="candidates-scroll">
        <div className="candidates-inner">
          {/* Aggregate Cohort Overview */}
          <div className="cohort-summary-bar">
            <div className="cohort-stat-tile">
              <div className="cohort-stat-icon">
                <Users size={17} />
              </div>
              <div>
                <div className="cohort-stat-val">{cohortStats.total}</div>
                <div className="cohort-stat-lbl">Cohort Profiles</div>
              </div>
            </div>
            <div className="cohort-stat-tile">
              <div className="cohort-stat-icon green">
                <Sparkles size={17} />
              </div>
              <div>
                <div className="cohort-stat-val">{cohortStats.avgPct}%</div>
                <div className="cohort-stat-lbl">Avg Completion</div>
              </div>
            </div>
            <div className="cohort-stat-tile">
              <div className="cohort-stat-icon indigo">
                <Award size={17} />
              </div>
              <div>
                <div className="cohort-stat-val">{cohortStats.perfect}</div>
                <div className="cohort-stat-lbl">31/31 Finished</div>
              </div>
            </div>
            <div className="cohort-stat-tile">
              <div className="cohort-stat-icon amber">
                <AlertTriangle size={17} />
              </div>
              <div>
                <div className="cohort-stat-val">{cohortStats.withGaps}</div>
                <div className="cohort-stat-lbl">Profiles With Gaps</div>
              </div>
            </div>
          </div>

          {/* Filter & Sort Toolbar */}
          <div className="candidates-toolbar">
            <div className="filter-pills" role="group" aria-label="Filter candidates">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`filter-pill ${filter === f.id ? 'active' : ''}`}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="chip chip-muted">
                {filtered.length} shown
              </span>
              <select
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort candidates"
              >
                <option value="progress">Sort: Progress</option>
                <option value="gaps">Sort: Most Gaps</option>
                <option value="experience">Sort: Experience</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>
            </div>
          </div>

          {/* Grid */}
          <div className="candidates-grid">
            {filtered.map((c, idx) => {
              const initials = c.member.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2);
              const pct = getCompletionPct(c);
              const passed = getPassedCount(c);
              const firstTry = getFirstTryCount(c);
              const gaps = getGapCount(c);
              const commitDays = c.signals?.commitDays ?? 0;

              return (
                <div
                  key={c.member.id}
                  className="candidate-card animate-scale-in"
                  style={{ animationDelay: `${Math.min(idx * 0.02, 0.25)}s` }}
                  onClick={() => onSelect(c)}
                  onKeyDown={(e) => handleKeyActivate(e, c)}
                  tabIndex={0}
                  role="button"
                  aria-label={`Start interview with ${c.member.name}`}
                >
                  <div className="candidate-card-head">
                    <div
                      className="candidate-avatar"
                      style={{ background: getAvatarGradient(c.member.id) }}
                    >
                      {initials}
                    </div>
                    <div className="candidate-card-copy">
                      <div className="candidate-name-row">
                        <h3>{c.member.name}</h3>
                        <span className="candidate-id">{c.member.id}</span>
                      </div>
                      <div className="candidate-role">
                        <Briefcase size={12} style={{ flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {c.member.jobRole}
                        </span>
                      </div>
                      <div className="candidate-meta">
                        <span className="candidate-meta-item">
                          <Clock size={11} /> {c.member.yearsExperience} yr
                          {c.member.yearsExperience !== 1 ? 's' : ''}
                        </span>
                        <span className="candidate-meta-item candidate-education" title={c.member.education}>
                          <GraduationCap size={11} /> {c.member.education}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="candidate-progress">
                    <div className="candidate-progress-head">
                      <span>Cohort Progress ({c.signals?.missionsCompleted ?? 0}/31)</span>
                      <span className="candidate-progress-value">{pct}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${pct >= 90 ? 'green' : pct < 65 ? 'amber' : ''}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="candidate-mini-stats">
                    <div className="candidate-mini-stat">
                      <div className="candidate-stat-value green">{passed}</div>
                      <div className="candidate-stat-label">
                        <CheckCircle2 size={9} /> Passed
                      </div>
                    </div>
                    <div className="candidate-mini-stat">
                      <div className="candidate-stat-value blue">{firstTry}</div>
                      <div className="candidate-stat-label">1st Try</div>
                    </div>
                    <div className="candidate-mini-stat">
                      <div className={`candidate-stat-value ${gaps > 0 ? 'amber' : ''}`}>
                        {gaps}
                      </div>
                      <div className="candidate-stat-label">
                        <SkipForward size={9} /> Gaps
                      </div>
                    </div>
                  </div>

                  <div className="candidate-card-footer">
                    <span className="candidate-commit-chip">
                      <Flame size={12} color="var(--amber)" />
                      {commitDays} commit days
                    </span>
                    <span className="candidate-card-cta">
                      Start Interview <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              );
            })}

            {filtered.length === 0 && (
              <div className="candidates-empty">
                <Users size={24} opacity={0.5} />
                <p style={{ color: 'var(--text-1)', fontWeight: 600 }}>No matching candidates</p>
                <p style={{ fontSize: 13 }}>Try clearing your search or switching filter pills.</p>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setSearch('');
                    setFilter('all');
                  }}
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

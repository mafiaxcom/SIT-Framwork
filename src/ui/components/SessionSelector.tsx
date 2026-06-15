import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/StateContext';
import { SessionSearchBar, SessionFilterPanel, SessionStatisticsPanel, SessionArchiveView, SessionActionsMenu } from './sessions';
import type { SessionSummaryDTO } from '../../application';
import { ALL_INSTRUMENT_TYPES, getInstrumentMetadata } from '../../instruments';
import type { InstrumentType } from '../../instruments';

type SessionStatus = 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';

const sectionStyle: React.CSSProperties = {
  maxWidth: '800px',
  margin: '0 auto',
};

const cardStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '12px 16px',
  margin: '6px 0',
  cursor: 'pointer',
  transition: 'box-shadow 0.15s',
};

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: '10px',
  fontSize: '0.75rem',
  fontWeight: 600,
  textTransform: 'uppercase',
};

const statusBadges: Record<string, React.CSSProperties> = {
  IN_PROGRESS: { ...badgeStyle, background: '#dbeafe', color: '#1e40af' },
  COMPLETED: { ...badgeStyle, background: '#d1fae5', color: '#065f46' },
  ABANDONED: { ...badgeStyle, background: '#f3f4f6', color: '#6b7280' },
};

const inputGroupStyle: React.CSSProperties = {
  marginBottom: 12,
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 600,
  marginBottom: 4,
  color: '#374151',
};

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  border: '1px solid #d1d5db',
  borderRadius: '4px',
  fontSize: '0.9rem',
};

function sortByStartedAtDesc<T extends { startedAt: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
}

export function SessionSelector() {
  const {
    sessionList,
    createSession,
    loadSession,
    setView,
    hasError,
    errorMessage,
    clearError,
    isProcessing,
    activeSession,
    pushError,
  } = useApp();

  const [instrument, setInstrument] = useState<InstrumentType | ''>('');
  const [timeframe, setTimeframe] = useState('H1');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [commandError, setCommandError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState<SessionStatus[]>([]);

  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    active: false,
    completed: false,
    abandoned: true,
  });

  const toggleSection = (section: string) => {
    setCollapsedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const validTimeframes = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1', 'MN'];

  // Sort session list by startedAt descending (most recent first) per S4
  const sortedList = useMemo(() => sortByStartedAtDesc(sessionList), [sessionList]);

  // Filter sessions by search query and status filters
  const filteredSessions = useMemo(() => {
    let result = sortedList;
    if (activeFilters.length > 0) {
      result = result.filter((s) => activeFilters.includes(s.status as SessionStatus));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(
        (s) =>
          s.instrument.toLowerCase().includes(q) ||
          s.timeframe.toLowerCase().includes(q) ||
          s.sessionId.toLowerCase().includes(q),
      );
    }
    return result;
  }, [sortedList, activeFilters, searchQuery]);

  const activeSessions = filteredSessions.filter((s) => s.status === 'IN_PROGRESS');
  const completedSessions = filteredSessions.filter((s) => s.status === 'COMPLETED');
  const abandonedSessions = filteredSessions.filter((s) => s.status === 'ABANDONED');

  const handleCreateSession = () => {
    setValidationError(null);
    setCommandError(null);
    clearError();

    if (!instrument) {
      setValidationError('Please select an instrument.');
      return;
    }

    const result = createSession(instrument, timeframe);
    if (!result.success) {
      const msg = result.error.displayMessage;
      setCommandError(msg);
      pushError(result.error.code, msg);
      return;
    }

    setInstrument('');
  };

  const handleSelectSession = (sessionId: string) => {
    const loaded = loadSession(sessionId);
    if (loaded) {
      // Look up the session status from the sorted list to determine view
      const summary = sortedList.find((s) => s.sessionId === sessionId);
      if (summary && (summary.status === 'COMPLETED' || summary.status === 'ABANDONED')) {
        setView('session-review');
      } else {
        setView('workflow');
      }
    }
  };

  const handleNavigate = (sessionId: string, view: 'workflow' | 'session-review' | 'analytics') => {
    const loaded = loadSession(sessionId);
    if (loaded) {
      setView(view);
    }
  };

  // Auto-navigate if session was auto-loaded (e.g., exactly one active session on start — §4.2 step 4)
  useEffect(() => {
    if (activeSession) {
      setView('workflow');
    }
  }, [activeSession, setView]);

  const renderSessionCard = (session: SessionSummaryDTO, variant?: 'active' | 'completed' | 'abandoned') => {
    const statusLabel =
      variant === 'active' ? 'Active' : variant === 'completed' ? 'Completed' : 'Abandoned';
    const isAbandoned = variant === 'abandoned';

    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={`${session.instrument} — ${session.timeframe}, ${statusLabel}, ${session.completedSteps} of ${session.totalSteps} steps`}
        data-testid={`session-card-${session.sessionId}`}
        style={isAbandoned ? { ...cardStyle, opacity: 0.7 } : cardStyle}
        onClick={() => handleSelectSession(session.sessionId)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelectSession(session.sessionId);
          }
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)'; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.boxShadow = 'none'; }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <strong>{session.instrument} — {session.timeframe}</strong>
            <span style={{ marginLeft: 8, ...statusBadges[session.status] ?? badgeStyle }}>
              {statusLabel}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {variant === 'active' && (
              <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                {session.currentStepId
                  ? `Step ${session.completedSteps + 1} of 13`
                  : 'Step - of 13'}
              </div>
            )}
            {variant === 'completed' && (
              <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                {session.totalScore !== null ? `Score: ${session.totalScore}` : '\u2014'}
              </div>
            )}
            {variant === 'abandoned' && (
              <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                {session.completedSteps}/13 steps
              </div>
            )}
            <SessionActionsMenu session={session} onNavigate={handleNavigate} />
          </div>
        </div>
        <div style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: 4 }}>
          Started: {new Date(session.startedAt).toLocaleString()}
          {variant === 'active' && (
            <>
              {' | '}
              Progress: {session.completedSteps}/13 ({session.progressPercent}%)
              {' | '}
              Score: In progress
            </>
          )}
          {variant === 'completed' && (
            <>{' | '} {session.completedSteps}/13 steps</>
          )}
        </div>
      </div>
    );
  };

  const displayError = validationError || commandError || errorMessage;

  const totalExisting = sessionList.length;
  const totalHasActive = sessionList.some((s) => s.status === 'IN_PROGRESS');
  const hasActiveFiltersOrSearch = activeFilters.length > 0 || searchQuery.trim().length > 0;
  const isFiltered = hasActiveFiltersOrSearch && filteredSessions.length === 0;

  return (
    <div style={sectionStyle}>
      <h2 style={{ marginBottom: 4 }}>Session Selector</h2>
      <p style={{ color: '#6b7280', fontSize: '0.9rem', marginTop: 0, marginBottom: 24 }}>
        Select an existing session or create a new one.
      </p>

      {displayError && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c',
          padding: '10px 14px', borderRadius: '6px', marginBottom: 16, fontSize: '0.875rem',
        }}>
          {displayError}
          <button
            aria-label="Dismiss error"
            style={{ marginLeft: 12, background: 'none', border: 'none', cursor: 'pointer', color: '#b91c1c', textDecoration: 'underline', fontSize: '0.8rem' }}
            onClick={() => { clearError(); setValidationError(null); setCommandError(null); }}
          >
            Dismiss
          </button>
        </div>
      )}

      <div style={{ ...cardStyle, cursor: 'default', marginBottom: 20 }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '1rem' }}>Create New Session</h3>

        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
          <div style={{ ...inputGroupStyle, flex: 1, marginBottom: 0 }}>
            <label style={labelStyle} htmlFor="instrument-input">Instrument</label>
            <select
              id="instrument-input"
              value={instrument}
              onChange={(e) => setInstrument(e.target.value as InstrumentType | '')}
              style={{
                width: '100%', padding: '8px 12px', border: '1px solid #d1d5db',
                borderRadius: '4px', fontSize: '0.9rem', boxSizing: 'border-box',
                background: '#fff',
              }}
              disabled={isProcessing}
            >
              <option value="">Select instrument...</option>
              {ALL_INSTRUMENT_TYPES.map((it) => {
                const meta = getInstrumentMetadata(it);
                return (
                  <option key={it} value={it}>
                    {meta?.displayName ?? it}
                  </option>
                );
              })}
            </select>
          </div>

          <div style={{ ...inputGroupStyle, marginBottom: 0, width: '150px' }}>
            <label style={labelStyle} htmlFor="timeframe-select">Timeframe</label>
            <select
              id="timeframe-select"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              style={selectStyle}
              disabled={isProcessing}
            >
              {validTimeframes.map((tf) => (
                <option key={tf} value={tf}>{tf}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleCreateSession}
            disabled={isProcessing || !instrument}
            style={{
              padding: '8px 20px',
              background: !instrument ? '#9ca3af' : '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: !instrument.trim() ? 'not-allowed' : 'pointer',
              fontSize: '0.9rem',
              fontWeight: 500,
              height: '38px',
              whiteSpace: 'nowrap',
            }}
          >
            {isProcessing ? 'Creating...' : 'Create Session'}
          </button>
        </div>
      </div>

      {totalExisting > 0 && <SessionStatisticsPanel sessions={sessionList} />}

      {totalExisting >= 2 && (
        <>
          <SessionSearchBar value={searchQuery} onChange={setSearchQuery} />
          <SessionFilterPanel activeFilters={activeFilters} onFilterChange={setActiveFilters} />
        </>
      )}

      {totalExisting === 0 && (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af' }}>
          <p style={{ fontSize: '1.1rem', marginBottom: 8 }}>No trading sessions yet.</p>
          <p style={{ fontSize: '0.9rem' }}>Create your first trading session to begin tracking your workflow.</p>
        </div>
      )}

      {totalExisting > 0 && !totalHasActive && !hasActiveFiltersOrSearch && (
        <div style={{ textAlign: 'center', padding: '30px 20px', color: '#9ca3af', marginBottom: 16, border: '1px dashed #d1d5db', borderRadius: '8px' }}>
          <p style={{ fontSize: '1.1rem', marginBottom: 8 }}>All sessions completed.</p>
          <p style={{ fontSize: '0.9rem' }}>Create a new session to continue your trading workflow.</p>
        </div>
      )}

      {isFiltered && (
        <div style={{ textAlign: 'center', padding: '30px 20px', color: '#9ca3af', marginBottom: 16, border: '1px dashed #d1d5db', borderRadius: '8px' }}>
          <p style={{ fontSize: '1.1rem', marginBottom: 8 }}>
            {activeFilters.length > 0 && searchQuery.trim()
              ? 'No sessions match your search or filters.'
              : activeFilters.length > 0
                ? 'No sessions match the selected filters.'
                : 'No sessions match your search.'}
          </p>
          <p style={{ fontSize: '0.9rem' }}>Try adjusting your search or filter criteria.</p>
        </div>
      )}

      {filteredSessions.length > 0 && (
        <SessionArchiveView
          activeSessions={activeSessions}
          completedSessions={completedSessions}
          abandonedSessions={abandonedSessions}
          collapsedSections={collapsedSections}
          onToggleSection={toggleSection}
          renderSessionCard={renderSessionCard}
          emptyState={null}
        />
      )}
    </div>
  );
}

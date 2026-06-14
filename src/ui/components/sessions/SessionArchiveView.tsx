// ============================================================
// src/ui/components/sessions/SessionArchiveView.tsx
//
// Session Archive View — separates sessions into Active,
// Completed, and Abandoned sections with expand/collapse.
//
// Default state:
//   - Active: expanded
//   - Completed: collapsed
//   - Abandoned: collapsed
//
// Purely presentational — no business logic.
// ============================================================

import React from 'react';
import type { SessionSummaryDTO } from '../../../application';

interface SessionArchiveViewProps {
  activeSessions: SessionSummaryDTO[];
  completedSessions: SessionSummaryDTO[];
  abandonedSessions: SessionSummaryDTO[];
  collapsedSections: Record<string, boolean>;
  onToggleSection: (section: string) => void;
  renderSessionCard: (session: SessionSummaryDTO, variant?: 'active' | 'completed' | 'abandoned') => React.ReactNode;
  emptyState: React.ReactNode;
}

const sectionStyle: React.CSSProperties = {
  marginBottom: 20,
};

const sectionHeaderStyle = (sectionColor: string): React.CSSProperties => ({
  fontSize: '0.9rem',
  fontWeight: 600,
  color: sectionColor,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginBottom: 8,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  userSelect: 'none',
  padding: '4px 0',
});

export function SessionArchiveView({
  activeSessions,
  completedSessions,
  abandonedSessions,
  collapsedSections,
  onToggleSection,
  renderSessionCard,
  emptyState,
}: SessionArchiveViewProps) {
  const renderSection = (
    label: string,
    sessions: SessionSummaryDTO[],
    sectionKey: string,
    color: string,
    variant: 'active' | 'completed' | 'abandoned',
  ) => {
    if (sessions.length === 0) return null;

    const isCollapsed = collapsedSections[sectionKey] ?? false;

    return (
      <div style={sectionStyle}>
        <div
          style={sectionHeaderStyle(color)}
          onClick={() => onToggleSection(sectionKey)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggleSection(sectionKey);
            }
          }}
          tabIndex={0}
          role="button"
          aria-expanded={!isCollapsed}
          aria-label={`${label}, ${isCollapsed ? 'collapsed' : 'expanded'}, ${sessions.length} sessions`}
        >
          <span style={{ fontSize: '0.7rem' }}>{isCollapsed ? '▶' : '▼'}</span>
          {label} ({sessions.length})
        </div>
        {!isCollapsed && sessions.map((session) => (
          <div key={session.sessionId}>
            {renderSessionCard(session, variant)}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div>
      {activeSessions.length === 0 &&
        completedSessions.length === 0 &&
        abandonedSessions.length === 0 ? (
        emptyState
      ) : (
        <>
          {renderSection('Active Sessions', activeSessions, 'active', '#1e40af', 'active')}
          {renderSection('Completed Sessions', completedSessions, 'completed', '#065f46', 'completed')}
          {renderSection('Abandoned Sessions', abandonedSessions, 'abandoned', '#6b7280', 'abandoned')}
        </>
      )}
    </div>
  );
}

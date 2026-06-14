// ============================================================
// src/ui/components/sessions/SessionGroupView.tsx
//
// Session Group View — groups sessions by a selected criterion
// (status, instrument, timeframe, or date) and displays each
// group with title and session count.
//
// Purely presentational — no business logic.
// ============================================================

import React, { useMemo } from 'react';
import type { SessionSummaryDTO } from '../../../application';

type GroupBy = 'status' | 'instrument' | 'timeframe' | 'date';

interface SessionGroupViewProps {
  sessions: SessionSummaryDTO[];
  groupBy: GroupBy;
  renderSessionCard: (session: SessionSummaryDTO) => React.ReactNode;
}

const sectionStyle: React.CSSProperties = {
  marginBottom: 20,
};

const groupHeaderStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  fontWeight: 600,
  color: '#6b7280',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginBottom: 8,
  padding: '4px 0',
  borderBottom: '1px solid #e5e7eb',
};

function formatDateGroup(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays < 1) return 'Today';
  if (diffDays < 2) return 'Yesterday';
  if (diffDays < 7) return 'This Week';
  if (diffDays < 30) return 'This Month';
  return 'Older';
}

function getGroupKey(session: SessionSummaryDTO, groupBy: GroupBy): string {
  switch (groupBy) {
    case 'status': {
      switch (session.status) {
        case 'IN_PROGRESS': return 'Active';
        case 'COMPLETED': return 'Completed';
        case 'ABANDONED': return 'Abandoned';
        default: return session.status;
      }
    }
    case 'instrument':
      return session.instrument;
    case 'timeframe':
      return `${session.timeframe} Sessions`;
    case 'date':
      return formatDateGroup(session.startedAt);
  }
}

const SORT_ORDER: Record<string, number> = {
  Active: 0,
  Completed: 1,
  Abandoned: 2,
  Today: 0,
  Yesterday: 1,
  'This Week': 2,
  'This Month': 3,
  Older: 4,
};

export function SessionGroupView({ sessions, groupBy, renderSessionCard }: SessionGroupViewProps) {
  const groups = useMemo(() => {
    const map = new Map<string, SessionSummaryDTO[]>();
    for (const session of sessions) {
      const key = getGroupKey(session, groupBy);
      const list = map.get(key) ?? [];
      list.push(session);
      map.set(key, list);
    }
    // Sort groups
    const sorted = Array.from(map.entries()).sort(([a], [b]) => {
      const aOrder = SORT_ORDER[a] ?? 99;
      const bOrder = SORT_ORDER[b] ?? 99;
      return aOrder - bOrder;
    });
    return sorted;
  }, [sessions, groupBy]);

  if (sessions.length === 0) {
    return null;
  }

  return (
    <div>
      {groups.map(([groupName, groupSessions]) => (
        <div key={groupName} style={sectionStyle}>
          <div style={groupHeaderStyle}>
            {groupName} ({groupSessions.length})
          </div>
          {groupSessions.map((session) => (
            <div key={session.sessionId}>
              {renderSessionCard(session)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export type { GroupBy };

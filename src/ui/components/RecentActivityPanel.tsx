import React, { useMemo } from 'react';

export interface ActivityEntry {
  id: string;
  type: string;
  label: string;
  description: string;
  timestamp: string;
  category?: string;
}

interface RecentActivityPanelProps {
  entries: ActivityEntry[];
  maxEntries?: number;
  onDismiss?: (id: string) => void;
  onClear?: () => void;
  onItemClick?: (entry: ActivityEntry) => void;
}

function formatTime(ts: string): string {
  try {
    const date = new Date(ts);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHrs / 24);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  } catch {
    return ts;
  }
}

const TYPE_ICONS: Record<string, string> = {
  session_created: '○',
  session_deleted: '✕',
  data_imported: '⇣',
  data_exported: '⇡',
  draft_recovered: '↶',
  migration_applied: '⚙',
  analytics_report_generated: '📊',
  analytics_report_exported: '📥',
  search_performed: '🔍',
  command_executed: '⌘',
  view_changed: '⇨',
  favorite_added: '★',
  favorite_removed: '☆',
};

export function RecentActivityPanel({
  entries,
  maxEntries = 50,
  onDismiss,
  onClear,
  onItemClick,
}: RecentActivityPanelProps) {
  const displayEntries = useMemo(
    () => entries.slice(0, maxEntries),
    [entries, maxEntries],
  );

  if (displayEntries.length === 0) {
    return (
      <div
        style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontSize: '0.9rem' }}
        role="status"
        aria-live="polite"
      >
        No recent activity
      </div>
    );
  }

  return (
    <div role="region" aria-label="Recent activity">
      {onClear && displayEntries.length > 0 && (
        <div style={{ padding: '8px 16px', borderBottom: '1px solid #e5e7eb', textAlign: 'right' }}>
          <button
            onClick={onClear}
            style={{
              background: 'none',
              border: 'none',
              color: '#6b7280',
              cursor: 'pointer',
              fontSize: '0.75rem',
              padding: '2px 8px',
            }}
            aria-label="Clear all activity"
          >
            Clear
          </button>
        </div>
      )}
      <div role="list" aria-label="Activity list">
        {displayEntries.map((entry) => (
          <div
            key={entry.id}
            role="listitem"
            onClick={() => onItemClick?.(entry)}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '10px 16px',
              borderBottom: '1px solid #f3f4f6',
              cursor: onItemClick ? 'pointer' : 'default',
              transition: 'background 0.1s',
            }}
            onMouseEnter={(e) => {
              if (onItemClick) e.currentTarget.style.background = '#f9fafb';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <span
              aria-hidden="true"
              style={{ fontSize: '1rem', flexShrink: 0, marginTop: 1 }}
            >
              {TYPE_ICONS[entry.type] || '•'}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 500, color: '#1f2937' }}>
                {entry.label}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 1 }}>
                {entry.description}
              </div>
            </div>
            <div
              style={{
                fontSize: '0.7rem',
                color: '#9ca3af',
                flexShrink: 0,
                marginTop: 2,
              }}
            >
              {formatTime(entry.timestamp)}
            </div>
            {onDismiss && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(entry.id);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#d1d5db',
                  fontSize: '0.8rem',
                  padding: '2px',
                  flexShrink: 0,
                }}
                aria-label={`Dismiss ${entry.label}`}
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

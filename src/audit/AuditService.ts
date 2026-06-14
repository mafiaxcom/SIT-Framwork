/**
 * AuditService — structured, timestamped audit log for
 * key application operations.
 *
 * Entries are stored in memory and can be exported or
 * integrated with the telemetry system.
 */

export type AuditAction =
  | 'session_created'
  | 'session_deleted'
  | 'data_imported'
  | 'data_exported'
  | 'draft_recovered'
  | 'draft_discarded'
  | 'migration_applied'
  | 'telemetry_configured'
  | 'analytics_report_generated'
  | 'analytics_report_exported'
  // Milestone 12 — Search & Productivity
  | 'search_performed'
  | 'command_executed'
  | 'favorite_added'
  | 'favorite_removed'
  | 'saved_search_created'
  | 'saved_search_deleted'
  | 'navigation_history_back'
  | 'navigation_history_forward';

export interface AuditEntry {
  id: string;
  action: AuditAction;
  timestamp: string;
  details?: Record<string, unknown>;
}

export class AuditService {
  private entries: AuditEntry[] = [];
  private maxEntries: number;

  constructor(maxEntries = 500) {
    this.maxEntries = maxEntries;
  }

  record(action: AuditAction, details?: Record<string, unknown>): void {
    const entry: AuditEntry = {
      id: this.generateId(),
      action,
      timestamp: new Date().toISOString(),
      details,
    };
    this.entries.push(entry);
    if (this.entries.length > this.maxEntries) {
      this.entries = this.entries.slice(-this.maxEntries);
    }
  }

  getAll(): AuditEntry[] {
    return [...this.entries];
  }

  query(action?: AuditAction, since?: string): AuditEntry[] {
    let filtered = this.entries;
    if (action) {
      filtered = filtered.filter((e) => e.action === action);
    }
    if (since) {
      filtered = filtered.filter((e) => e.timestamp >= since);
    }
    return [...filtered];
  }

  clear(): void {
    this.entries = [];
  }

  get count(): number {
    return this.entries.length;
  }

  private generateId(): string {
    return `audit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

// ============================================================
// src/ui/components/analytics/KnowledgeDashboard.tsx
//
// WR-5.0 Workstream E: Knowledge Dashboard.
//
// Displays institutional learnings, persistent patterns,
// strongest relationships, most common breakdowns, and
// most reliable behaviors.
//
// DESIGN RULES:
//   1. Read-only — never modifies data
//   2. Deterministic rendering
//   3. Empty states for missing data
//   4. Accessible
// ============================================================

import React from 'react';

// ============================================================
// Types
// ============================================================

export interface MemoryDisplay {
  id: string;
  title: string;
  description: string;
  confidence: number;
  category: string;
  observationCount: number;
}

export interface PatternDisplay {
  id: string;
  label: string;
  totalOccurrences: number;
  weeklyPersistence: number;
  monthlyPersistence: number;
  quarterlyPersistence: number;
  volatilityScore: number;
}

export interface RelationshipDisplay {
  source: string;
  target: string;
  strength: number;
  evidenceCount: number;
}

export interface BreakdownDisplay {
  pattern: string;
  count: number;
  percentage: number;
}

export interface BehaviorDisplay {
  description: string;
  practitionerCount: number;
  reliability: number;
}

export interface KnowledgeDashboardProps {
  memories?: MemoryDisplay[];
  patterns?: PatternDisplay[];
  relationships?: RelationshipDisplay[];
  breakdowns?: BreakdownDisplay[];
  behaviors?: BehaviorDisplay[];
}

// ============================================================
// StatCard sub-component
// ============================================================

function StatCard({ label, value, subtext }: { label: string; value: string | number; subtext?: string }) {
  return (
    <div
      className="stat-card"
      role="status"
      aria-label={`${label}: ${value}${subtext ? ` (${subtext})` : ''}`}
    >
      <span className="stat-card-label">{label}</span>
      <span className="stat-card-value">{value}</span>
      {subtext && <span className="stat-card-subtext">{subtext}</span>}
    </div>
  );
}

// ============================================================
// Section wrapper
// ============================================================

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="research-section" aria-label={title}>
      <h3 className="research-section-title">{title}</h3>
      {children}
    </section>
  );
}

// ============================================================
// KnowledgeDashboard Component
// ============================================================

export function KnowledgeDashboard({
  memories,
  patterns,
  relationships,
  breakdowns,
  behaviors,
}: KnowledgeDashboardProps) {
  return (
    <div className="research-dashboard" role="region" aria-label="Knowledge Dashboard">
      {/* Read-only banner */}
      <div className="read-only-banner" role="note" aria-label="Read-only indicator">
        Knowledge Dashboard — Read Only
      </div>

      {/* Institutional Learnings */}
      <Section title="Institutional Learnings">
        {memories && memories.length > 0 ? (
          <div className="trend-grid">
            {memories.map((m) => (
              <StatCard
                key={m.id}
                label={m.title}
                value={`${Math.round(m.confidence * 100)}% confidence`}
                subtext={`${m.observationCount} observations — ${m.description.length > 60 ? m.description.slice(0, 60) + '...' : m.description}`}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state" role="status">No institutional learnings available.</div>
        )}
      </Section>

      {/* Persistent Patterns */}
      <Section title="Persistent Patterns">
        {patterns && patterns.length > 0 ? (
          <div className="cohort-grid">
            {patterns
              .sort((a, b) => b.monthlyPersistence - a.monthlyPersistence)
              .map((p) => (
                <StatCard
                  key={p.id}
                  label={p.label}
                  value={`Persistence: ${Math.round(p.monthlyPersistence * 100)}%`}
                  subtext={`${p.totalOccurrences} occurrences, volatility ${Math.round(p.volatilityScore * 100)}%`}
                />
              ))}
          </div>
        ) : (
          <div className="empty-state" role="status">No persistent pattern data available.</div>
        )}
      </Section>

      {/* Strongest Relationships */}
      <Section title="Strongest Relationships">
        {relationships && relationships.length > 0 ? (
          <div className="trend-grid">
            {relationships
              .sort((a, b) => b.strength - a.strength)
              .slice(0, 6)
              .map((r, idx) => (
                <StatCard
                  key={`rel-${idx}`}
                  label={`${r.source} → ${r.target}`}
                  value={`Strength: ${Math.round(r.strength * 100)}%`}
                  subtext={`${r.evidenceCount} evidence points`}
                />
              ))}
          </div>
        ) : (
          <div className="empty-state" role="status">No relationship data available.</div>
        )}
      </Section>

      {/* Most Common Breakdowns */}
      <Section title="Most Common Breakdowns">
        {breakdowns && breakdowns.length > 0 ? (
          <div className="trend-grid">
            {breakdowns
              .sort((a, b) => b.count - a.count)
              .map((b, idx) => (
                <StatCard
                  key={`bd-${idx}`}
                  label={b.pattern}
                  value={`${b.count} occurrences`}
                  subtext={`${b.percentage}% of sessions`}
                />
              ))}
          </div>
        ) : (
          <div className="empty-state" role="status">No breakdown data available.</div>
        )}
      </Section>

      {/* Most Reliable Behaviors */}
      <Section title="Most Reliable Behaviors">
        {behaviors && behaviors.length > 0 ? (
          <div className="trend-grid">
            {behaviors
              .sort((a, b) => b.reliability - a.reliability)
              .map((b, idx) => (
                <StatCard
                  key={`bh-${idx}`}
                  label={b.description.length > 50 ? b.description.slice(0, 50) + '...' : b.description}
                  value={`${Math.round(b.reliability * 100)}% reliable`}
                  subtext={`${b.practitionerCount} practitioners`}
                />
              ))}
          </div>
        ) : (
          <div className="empty-state" role="status">No behavior data available.</div>
        )}
      </Section>
    </div>
  );
}

export default KnowledgeDashboard;

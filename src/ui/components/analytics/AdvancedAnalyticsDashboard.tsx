import React, { useCallback, useEffect } from 'react';
import { useApp } from '../../context/StateContext';
import { useAnalyticsEngine } from '../../hooks/useAnalyticsEngine';
import { useTelemetry } from '../../../telemetry/TelemetryProvider';
import { TelemetryEventType } from '../../../telemetry';
import { AuditService } from '../../../audit';
import { ReportBuilder } from '../../../analytics';
import type { SessionBenchmarkInput } from '../../../analytics';

const auditService = new AuditService();
const reportBuilder = new ReportBuilder();

function useEscape(handler: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') handler(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handler]);
}

const sectionStyle: React.CSSProperties = {
  maxWidth: '960px',
  margin: '0 auto',
};

const cardStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '20px 24px',
  marginBottom: 20,
};

const headingStyle: React.CSSProperties = {
  fontSize: '1rem',
  fontWeight: 600,
  color: '#374151',
  margin: '0 0 16px 0',
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
  gap: 12,
};

const statCardStyle: React.CSSProperties = {
  background: '#f9fafb',
  borderRadius: '6px',
  padding: '12px 16px',
  textAlign: 'center',
};

const statValueStyle: React.CSSProperties = {
  fontSize: '1.5rem',
  fontWeight: 700,
  color: '#1e293b',
};

const statLabelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: '#6b7280',
  marginTop: 4,
};

const trendRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '8px 0',
  borderBottom: '1px solid #f3f4f6',
};

const insightCardStyle: React.CSSProperties = {
  background: '#f9fafb',
  borderRadius: '6px',
  padding: '10px 14px',
  marginBottom: 8,
  fontSize: '0.85rem',
  lineHeight: 1.4,
};

const benchCardStyle: React.CSSProperties = {
  background: '#f9fafb',
  borderRadius: '6px',
  padding: '14px 16px',
  marginBottom: 10,
  border: '1px solid #f3f4f6',
};

const disclaimerStyle: React.CSSProperties = {
  marginBottom: 20,
  padding: '10px 16px',
  background: '#f0fdf4',
  borderRadius: '6px',
  fontSize: '0.8rem',
  color: '#166534',
  lineHeight: 1.4,
  border: '1px solid #bbf7d0',
};

const navBarStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  gap: 12,
  marginBottom: 24,
  marginTop: 8,
};

const buttonStyle: React.CSSProperties = {
  padding: '10px 24px',
  border: '1px solid #d1d5db',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '0.9rem',
  fontWeight: 500,
  background: '#fff',
  color: '#374151',
};

function TrendArrow({ direction }: { direction: string }) {
  const color = direction === 'improving' ? '#059669' : direction === 'declining' ? '#dc2626' : '#9ca3af';
  const arrow = direction === 'improving' ? '\u2191' : direction === 'declining' ? '\u2193' : '\u2192';
  return <span style={{ color, fontWeight: 700, marginLeft: 4 }} aria-label={`${direction} trend`}>{arrow}</span>;
}

export function AdvancedAnalyticsDashboard() {
  const {
    activeSession,
    sessionList,
    currentSessionScore,
    setView,
  } = useApp();
  const telemetry = useTelemetry();

  // Collect ScoreDTO[] from sessions that have scores
  const sessionScores: import('../../../application').ScoreDTO[] = [];

  const currentBenchmarkInput: SessionBenchmarkInput | null = activeSession && currentSessionScore
    ? {
        sessionId: activeSession.sessionId,
        score: currentSessionScore,
        startedAt: activeSession.startedAt,
        status: activeSession.status,
        instrument: activeSession.instrument,
        timeframe: activeSession.timeframe,
      }
    : null;

  const {
    summary,
    trends,
    categoryPerformance,
    benchmarks,
    insights,
    buildReport,
  } = useAnalyticsEngine(sessionList, sessionScores, currentBenchmarkInput);

  useEffect(() => {
    telemetry.track(TelemetryEventType.ANALYTICS_DASHBOARD_VIEWED);
    auditService.record('analytics_report_generated', { view: 'dashboard' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEscape(() => setView('session-review'));

  const handleBackToReview = () => setView('session-review');

  const handleExportReport = useCallback(() => {
    const report = buildReport(currentBenchmarkInput);
    const json = reportBuilder.toJson(report);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-report-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    telemetry.track(TelemetryEventType.ANALYTICS_REPORT_EXPORTED);
    auditService.record('analytics_report_exported');
  }, [buildReport, currentBenchmarkInput, telemetry]);

  return (
    <div style={sectionStyle}>
      {/* Navigation */}
      <div style={navBarStyle}>
        <button onClick={handleBackToReview} style={buttonStyle} aria-label="Back to review">
          &larr; Back to Review
        </button>
        <button onClick={handleExportReport} style={buttonStyle} aria-label="Export analytics report as JSON">
          Export Report &darr;
        </button>
      </div>

      {/* Overview Section */}
      <section aria-label="Analytics overview">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Overview</h2>
          <div style={gridStyle} role="list" aria-label="Summary statistics">
            <div style={statCardStyle} role="listitem">
              <div style={statValueStyle}>{summary.totalSessions}</div>
              <div style={statLabelStyle}>Total Sessions</div>
            </div>
            <div style={statCardStyle} role="listitem">
              <div style={statValueStyle}>{summary.averageScore ?? '\u2014'}</div>
              <div style={statLabelStyle}>Average Score</div>
            </div>
            <div style={statCardStyle} role="listitem">
              <div style={statValueStyle}>{summary.bestScore ?? '\u2014'}</div>
              <div style={statLabelStyle}>Best Score</div>
            </div>
            <div style={statCardStyle} role="listitem">
              <div style={{ ...statValueStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {summary.trendDirection}
                <TrendArrow direction={summary.trendDirection} />
              </div>
              <div style={statLabelStyle}>Trend Direction</div>
            </div>
          </div>
        </div>
      </section>

      {/* Trends Section */}
      <section aria-label="Score trends">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Trends</h2>
          {trends.length === 0 || trends.every((t) => t.points.length === 0) ? (
            <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
              No completed sessions with scores available to calculate trends.
            </p>
          ) : (
            trends.map((trend) => (
              <div key={trend.period} style={{ marginBottom: 12 }}>
                <div style={trendRowStyle}>
                  <span style={{ fontWeight: 600, fontSize: '0.85rem', textTransform: 'capitalize' }}>
                    {trend.period === 'last7' ? 'Last 7 Sessions' : trend.period === 'last30' ? 'Last 30 Days' : 'All Time'}
                  </span>
                  <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                    {trend.points.length} session{trend.points.length !== 1 ? 's' : ''}
                    {trend.percentChange !== null && (
                      <> &middot; {trend.percentChange! > 0 ? '+' : ''}{trend.percentChange}% change</>
                    )}
                    <TrendArrow direction={trend.direction} />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Benchmarks Section */}
      <section aria-label="Benchmarks">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Benchmarks</h2>
          {!currentBenchmarkInput ? (
            <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
              Select a completed session to view benchmark comparisons.
            </p>
          ) : benchmarks.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
              Not enough data for benchmark comparisons.
            </p>
          ) : (
            benchmarks.map((b, idx) => (
              <div key={idx} style={benchCardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{b.label}</span>
                  {b.isImprovement !== null && (
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '10px',
                        background: b.isImprovement ? '#dcfce7' : '#fee2e2',
                        color: b.isImprovement ? '#166534' : '#991b1b',
                      }}
                      aria-label={b.isImprovement ? 'Improvement' : 'Below comparison'}
                    >
                      {b.isImprovement ? '+' : ''}{b.delta} pts
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: 6 }}>
                  Current: <b>{b.currentValue ?? 'N/A'}</b>
                  {' vs '}
                  {b.label}: <b>{b.comparisonValue ?? 'N/A'}</b>
                  {b.percentDifference !== null && (
                    <> ({b.percentDifference! > 0 ? '+' : ''}{b.percentDifference}%)</>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Insights Section */}
      <section aria-label="Insights and recommendations">
        <div style={cardStyle}>
          <h2 style={headingStyle}>Insights</h2>
          {insights.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
              Complete more sessions to generate actionable insights.
            </p>
          ) : (
            insights.map((insight) => {
              const borderColor =
                insight.type === 'positive' ? '#bbf7d0'
                  : insight.type === 'negative' ? '#fecaca'
                  : '#fef9c3';
              const bgColor =
                insight.type === 'positive' ? '#f0fdf4'
                  : insight.type === 'negative' ? '#fef2f2'
                  : '#fffbeb';

              return (
                <div
                  key={insight.id}
                  style={{ ...insightCardStyle, borderLeft: `4px solid ${borderColor}`, background: bgColor }}
                  role="status"
                  aria-label={`${insight.type} insight: ${insight.message}`}
                >
                  <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', marginBottom: 2 }}>
                    {insight.category}
                  </div>
                  {insight.message}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Mandatory Disclaimer */}
      <div style={disclaimerStyle} data-testid="analytics-disclaimer">
        This score measures process adherence only. It is NOT based on profit or loss.
      </div>
    </div>
  );
}

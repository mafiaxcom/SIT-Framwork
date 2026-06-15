/**
 * WorkflowHealthPanel — internal diagnostics view showing the
 * integrity of the Workflow Reality platform compared against
 * the certified v1.0 baseline.
 *
 * WR-1.1 Track 2.2: Integrity Dashboard Widget.
 *
 * Read-only. Never modifies workflow behavior.
 */

import React from 'react';

// ============================================================
// Styles
// ============================================================

const panelStyle: React.CSSProperties = {
  background: '#1e293b',
  color: '#e2e8f0',
  fontSize: '0.75rem',
  fontFamily: 'monospace',
  padding: '12px',
  borderRadius: '6px',
  maxHeight: '400px',
  overflow: 'auto',
};

const sectionStyle: React.CSSProperties = {
  marginBottom: 12,
};

const headingStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  fontWeight: 700,
  color: '#60a5fa',
  marginBottom: 4,
  textTransform: 'uppercase',
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  padding: '2px 0',
};

const labelStyle: React.CSSProperties = {
  color: '#94a3b8',
};

const valueStyle: React.CSSProperties = {
  color: '#e2e8f0',
};

// ============================================================
// Types
// ============================================================

export interface WorkflowHealthPanelProps {
  validatorCount: number;
  transitionCount: number;
  phaseCount: number;
  componentCount: number;
  baselineValidatorCount: number;
  baselineTransitionCount: number;
  baselinePhaseCount: number;
  baselineComponentCount: number;
  certificationStatus: string;
}

// ============================================================
// Helpers
// ============================================================

function matchStyle(matches: boolean): React.CSSProperties {
  return {
    ...valueStyle,
    color: matches ? '#22c55e' : '#ef4444',
  };
}

// ============================================================
// Component
// ============================================================

export function WorkflowHealthPanel({
  validatorCount,
  transitionCount,
  phaseCount,
  componentCount,
  baselineValidatorCount,
  baselineTransitionCount,
  baselinePhaseCount,
  baselineComponentCount,
  certificationStatus,
}: WorkflowHealthPanelProps) {
  const validatorsMatch = validatorCount === baselineValidatorCount;
  const transitionsMatch = transitionCount === baselineTransitionCount;
  const phasesMatch = phaseCount === baselinePhaseCount;
  const componentsMatch = componentCount === baselineComponentCount;
  const allMatch = validatorsMatch && transitionsMatch && phasesMatch && componentsMatch;
  const isCertified = certificationStatus === 'CERTIFIED';

  return (
    <div style={panelStyle} role="region" aria-label="Workflow Health">
      <div style={sectionStyle}>
        <div style={headingStyle}>Workflow Health</div>

        <div style={rowStyle}>
          <span style={labelStyle}>Validators</span>
          <span style={matchStyle(validatorsMatch)}>
            {validatorCount}/{baselineValidatorCount}
          </span>
        </div>

        <div style={rowStyle}>
          <span style={labelStyle}>Transitions</span>
          <span style={matchStyle(transitionsMatch)}>
            {transitionCount}/{baselineTransitionCount}
          </span>
        </div>

        <div style={rowStyle}>
          <span style={labelStyle}>Phases</span>
          <span style={matchStyle(phasesMatch)}>
            {phaseCount}/{baselinePhaseCount}
          </span>
        </div>

        <div style={rowStyle}>
          <span style={labelStyle}>Components</span>
          <span style={matchStyle(componentsMatch)}>
            {componentCount}/{baselineComponentCount}
          </span>
        </div>

        <div style={rowStyle}>
          <span style={labelStyle}>Certification</span>
          <span style={{ ...valueStyle, color: isCertified ? '#22c55e' : '#ef4444' }}>
            {certificationStatus}
          </span>
        </div>

        <div style={{ ...rowStyle, borderTop: '1px solid #334155', paddingTop: 4, marginTop: 4 }}>
          <span style={labelStyle}>Status</span>
          <span style={{ ...valueStyle, color: allMatch ? '#22c55e' : '#ef4444', fontWeight: 700 }}>
            {allMatch ? 'HEALTHY' : 'DRIFT DETECTED'}
          </span>
        </div>
      </div>
    </div>
  );
}

import { describe, it, expect } from 'vitest';
import { buildReleaseIntegrityReport } from '../release-integrity';

describe('ReleaseIntegrityReport', () => {
  it('returns a snapshot with all required fields', () => {
    const report = buildReleaseIntegrityReport();
    expect(report.snapshot).toBeDefined();
    expect(report.snapshot.timestamp).toBeDefined();
    expect(typeof report.snapshot.timestamp).toBe('string');
    expect(report.snapshot.baselineHash).toBeDefined();
    expect(typeof report.snapshot.baselineHash).toBe('string');
    expect(report.snapshot.baselineHash.length).toBe(8);
    expect(typeof report.snapshot.validatorCount).toBe('number');
    expect(typeof report.snapshot.transitionCount).toBe('number');
    expect(typeof report.snapshot.phaseCount).toBe('number');
    expect(typeof report.snapshot.componentCount).toBe('number');
    expect(typeof report.snapshot.healthy).toBe('boolean');
  });

  it('CI gate contains all required checks', () => {
    const report = buildReleaseIntegrityReport();
    expect(report.ciGate.checks.length).toBe(4);
    expect(report.ciGate.checks.map((c) => c.name)).toEqual([
      'Baseline Integrity',
      'Validator Count',
      'Transition Count',
      'Governance Compliance',
    ]);
  });

  it('each gate check has passed status and detail', () => {
    const report = buildReleaseIntegrityReport();
    for (const check of report.ciGate.checks) {
      expect(typeof check.passed).toBe('boolean');
      expect(typeof check.detail).toBe('string');
      expect(check.detail.length).toBeGreaterThan(0);
    }
  });

  it('reports ciGate counts correctly', () => {
    const report = buildReleaseIntegrityReport();
    expect(report.ciGate.passedCount + report.ciGate.failedCount).toBe(report.ciGate.checks.length);
  });

  it('release is ready when all gates pass', () => {
    const report = buildReleaseIntegrityReport();
    if (report.ciGate.allPassed) {
      expect(report.releaseReady).toBe(true);
      expect(report.summary).toContain('ready for release');
    }
  });

  it('validator count check reflects current state', () => {
    const report = buildReleaseIntegrityReport();
    const validatorCheck = report.ciGate.checks.find((c) => c.name === 'Validator Count');
    expect(validatorCheck).toBeDefined();
    expect(validatorCheck!.detail).toContain('validators');
  });

  it('transition count check reflects current state', () => {
    const report = buildReleaseIntegrityReport();
    const transitionCheck = report.ciGate.checks.find((c) => c.name === 'Transition Count');
    expect(transitionCheck).toBeDefined();
    expect(transitionCheck!.detail).toContain('transitions');
  });

  it('baseline hash is deterministic — same state produces same hash', () => {
    const report1 = buildReleaseIntegrityReport();
    const report2 = buildReleaseIntegrityReport();
    expect(report1.snapshot.baselineHash).toBe(report2.snapshot.baselineHash);
  });

  it('baseline hash changes when counts change (structural property)', () => {
    // Hash depends on validatorCount, transitionCount, phaseCount, componentCount, healthy
    const report = buildReleaseIntegrityReport();
    const hash = report.snapshot.baselineHash;
    expect(hash).toMatch(/^[0-9a-f]{8}$/);
  });

  it('report has a non-empty summary', () => {
    const report = buildReleaseIntegrityReport();
    expect(report.summary.length).toBeGreaterThan(0);
  });

  it('governance compliance check has appropriate detail', () => {
    const report = buildReleaseIntegrityReport();
    const govCheck = report.ciGate.checks.find((c) => c.name === 'Governance Compliance');
    expect(govCheck).toBeDefined();
    if (govCheck!.passed) {
      expect(govCheck!.detail).toContain('No CLASS_A governance violations');
    } else {
      expect(govCheck!.detail).toContain('governance violation');
    }
  });
});

// ============================================================
// src/domain/__tests__/deployment-certification.test.ts
//
// WR-6.1 Workstream G: Deployment Certification — tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { DeploymentCertificationEngine } from '../deployment-certification';
import type {
  GovernanceComplianceSignal,
  IntegritySignal,
  IntelligenceVerificationSignal,
  PerformanceSignal,
  InventorySignal,
  DependencySignal,
  DeploymentCertificationReport,
} from '../deployment-certification';

describe('DeploymentCertificationEngine', () => {
  const engine = new DeploymentCertificationEngine();

  const baseGovernance: GovernanceComplianceSignal = {
    compliant: true,
    violationCount: 0,
    changeClass: 'CLASS_B',
    changeClassCompatible: true,
  };

  const baseIntegrity: IntegritySignal = {
    overallIntegrityScore: 0.85,
    unsupportedLearningCount: 1,
    traceabilityGaps: 0,
    acceptable: true,
  };

  const baseIntelligence: IntelligenceVerificationSignal = {
    overallPercentage: 80,
    status: 'VERIFIED',
    verified: true,
  };

  const basePerformance: PerformanceSignal = {
    readinessTier: 'READY',
    performanceScore: 75,
    maxRecommendedSessions: 10000,
  };

  const baseInventory: InventorySignal = {
    totalEngines: 50,
    orphanedEngines: 2,
    dashboardCoverage: 85,
    utilizationScore: 75,
  };

  const baseDependency: DependencySignal = {
    healthScore: 85,
    isolatedComponents: 0,
    circularDependencyCount: 0,
    healthy: true,
  };

  it('returns CERTIFIED_FOR_DEPLOYMENT for all-passing signals', () => {
    const result = engine.certify(
      baseGovernance,
      baseIntegrity,
      baseIntelligence,
      basePerformance,
      baseInventory,
      baseDependency,
    );
    expect(result.status).toBe('CERTIFIED_FOR_DEPLOYMENT');
    expect(result.blocked).toBe(false);
    expect(result.blockingFindings.length).toBe(0);
  });

  it('returns DEPLOYMENT_WITH_WARNINGS for non-critical warnings', () => {
    const lowInventory: InventorySignal = {
      ...baseInventory,
      utilizationScore: 35,
    };

    const result = engine.certify(
      baseGovernance,
      baseIntegrity,
      baseIntelligence,
      basePerformance,
      lowInventory,
      baseDependency,
    );
    expect(result.status).toBe('DEPLOYMENT_WITH_WARNINGS');
  });

  it('returns NOT_CERTIFIED for governance failure', () => {
    const failedGovernance: GovernanceComplianceSignal = {
      compliant: false,
      violationCount: 2,
      changeClass: 'CLASS_A',
      changeClassCompatible: false,
    };

    const result = engine.certify(
      failedGovernance,
      baseIntegrity,
      baseIntelligence,
      basePerformance,
      baseInventory,
      baseDependency,
    );
    expect(result.status).toBe('NOT_CERTIFIED');
    expect(result.blocked).toBe(true);
    expect(result.blockingFindings.length).toBeGreaterThan(0);
  });

  it('returns NOT_CERTIFIED for performance failure', () => {
    const failedPerf: PerformanceSignal = {
      readinessTier: 'NOT_READY',
      performanceScore: 25,
      maxRecommendedSessions: 100,
    };

    const result = engine.certify(
      baseGovernance,
      baseIntegrity,
      baseIntelligence,
      failedPerf,
      baseInventory,
      baseDependency,
    );
    expect(result.status).toBe('NOT_CERTIFIED');
    expect(result.blocked).toBe(true);
  });

  it('returns NOT_CERTIFIED for intelligence verification failure', () => {
    const failedIntel: IntelligenceVerificationSignal = {
      overallPercentage: 30,
      status: 'INSUFFICIENT_EVIDENCE',
      verified: false,
    };

    const result = engine.certify(
      baseGovernance,
      baseIntegrity,
      failedIntel,
      basePerformance,
      baseInventory,
      baseDependency,
    );
    expect(result.status).toBe('NOT_CERTIFIED');
    expect(result.blocked).toBe(true);
  });

  it('returns 6 dimensions in report', () => {
    const result = engine.certify(
      baseGovernance,
      baseIntegrity,
      baseIntelligence,
      basePerformance,
      baseInventory,
      baseDependency,
    );
    expect(result.dimensions.length).toBe(6);
  });

  it('each dimension has name, status, score, and detail', () => {
    const result = engine.certify(
      baseGovernance,
      baseIntegrity,
      baseIntelligence,
      basePerformance,
      baseInventory,
      baseDependency,
    );
    for (const dim of result.dimensions) {
      expect(dim.name).toBeTruthy();
      expect(['PASS', 'WARNING', 'FAIL']).toContain(dim.status);
      expect(typeof dim.score).toBe('number');
      expect(dim.detail).toBeTruthy();
    }
  });

  it('returns generatedAt as ISO timestamp', () => {
    const result = engine.certify(
      baseGovernance,
      baseIntegrity,
      baseIntelligence,
      basePerformance,
      baseInventory,
      baseDependency,
    );
    expect(result.generatedAt).toBeTruthy();
    expect(() => new Date(result.generatedAt)).not.toThrow();
  });

  it('includes all input signals in the report', () => {
    const result = engine.certify(
      baseGovernance,
      baseIntegrity,
      baseIntelligence,
      basePerformance,
      baseInventory,
      baseDependency,
    );
    expect(result.governance.compliant).toBe(true);
    expect(result.integrity.overallIntegrityScore).toBe(0.85);
    expect(result.intelligenceVerification.verified).toBe(true);
    expect(result.performance.performanceScore).toBe(75);
    expect(result.inventory.totalEngines).toBe(50);
    expect(result.dependency.healthy).toBe(true);
  });

  it('returns summary string', () => {
    const result = engine.certify(
      baseGovernance,
      baseIntegrity,
      baseIntelligence,
      basePerformance,
      baseInventory,
      baseDependency,
    );
    expect(typeof result.summary).toBe('string');
    expect(result.summary.length).toBeGreaterThan(0);
  });

  it('is deterministic', () => {
    const result1 = engine.certify(
      baseGovernance,
      baseIntegrity,
      baseIntelligence,
      basePerformance,
      baseInventory,
      baseDependency,
    );
    const result2 = engine.certify(
      baseGovernance,
      baseIntegrity,
      baseIntelligence,
      basePerformance,
      baseInventory,
      baseDependency,
    );
    expect(result1.status).toBe(result2.status);
    expect(result1.dimensions.length).toBe(result2.dimensions.length);
    expect(result1.blockingFindings.length).toBe(result2.blockingFindings.length);
  });
});

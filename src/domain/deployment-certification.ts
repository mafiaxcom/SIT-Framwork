// ============================================================
// src/domain/deployment-certification.ts
//
// WR-6.1 Workstream G: Deployment Certification Report.
//
// Aggregates all readiness signals:
//   - Governance compliance
//   - Meta-learning integrity
//   - Intelligence verification
//   - Performance audit
//   - Inventory audit
//   - Dependency audit
//
// DESIGN RULES:
//   1. Pure function — no side effects, no I/O
//   2. Read-only — never modifies inputs
//   3. Deterministic — same input always same output
//   4. CLASS_B — no workflow/state-machine/governance changes
// ============================================================

// ============================================================
// Types
// ============================================================

export type CertificationStatus =
  | 'CERTIFIED_FOR_DEPLOYMENT'
  | 'DEPLOYMENT_WITH_WARNINGS'
  | 'NOT_CERTIFIED';

export interface GovernanceComplianceSignal {
  /** Whether all governance checks pass. */
  compliant: boolean;
  /** Number of violations found. */
  violationCount: number;
  /** Change classification — should be CLASS_B. */
  changeClass: string;
  /** Whether the change class is compatible with deployment. */
  changeClassCompatible: boolean;
}

export interface IntegritySignal {
  /** Meta-learning integrity score (0-1). */
  overallIntegrityScore: number;
  /** Number of unsupported learning claims. */
  unsupportedLearningCount: number;
  /** Number of traceability gaps. */
  traceabilityGaps: number;
  /** Whether integrity is acceptable. */
  acceptable: boolean;
}

export interface IntelligenceVerificationSignal {
  /** Overall verification percentage (0-100). */
  overallPercentage: number;
  /** Overall status. */
  status: string;
  /** Whether intelligence is verified. */
  verified: boolean;
}

export interface PerformanceSignal {
  /** Performance readiness tier. */
  readinessTier: string;
  /** Performance score (0-100). */
  performanceScore: number;
  /** Max recommended sessions before degradation. */
  maxRecommendedSessions: number;
}

export interface InventorySignal {
  /** Total engines inventoried. */
  totalEngines: number;
  /** Number of orphaned engines. */
  orphanedEngines: number;
  /** Dashboard coverage percentage. */
  dashboardCoverage: number;
  /** Utilization score (0-100). */
  utilizationScore: number;
}

export interface DependencySignal {
  /** Dependency graph health score (0-100). */
  healthScore: number;
  /** Number of isolated components. */
  isolatedComponents: number;
  /** Number of circular dependencies. */
  circularDependencyCount: number;
  /** Whether dependency graph is healthy. */
  healthy: boolean;
}

export interface CertificationDimension {
  name: string;
  status: 'PASS' | 'WARNING' | 'FAIL';
  score: number;
  detail: string;
}

export interface DeploymentCertificationReport {
  /** Overall certification status. */
  status: CertificationStatus;
  /** Per-dimension certification results. */
  dimensions: CertificationDimension[];
  /** Governance compliance signal. */
  governance: GovernanceComplianceSignal;
  /** Integrity signal. */
  integrity: IntegritySignal;
  /** Intelligence verification signal. */
  intelligenceVerification: IntelligenceVerificationSignal;
  /** Performance audit signal. */
  performance: PerformanceSignal;
  /** Inventory audit signal. */
  inventory: InventorySignal;
  /** Dependency audit signal. */
  dependency: DependencySignal;
  /** Whether deployment is blocked. */
  blocked: boolean;
  /** Blocking findings if NOT_CERTIFIED. */
  blockingFindings: string[];
  /** Overall summary. */
  summary: string;
  /** ISO timestamp of certification. */
  generatedAt: string;
}

// ============================================================
// Thresholds
// ============================================================

const INTEGRITY_MIN_SCORE = 0.7;
const INTELLIGENCE_MIN_PERCENTAGE = 60;
const PERFORMANCE_MIN_SCORE = 50;
const UTILIZATION_MIN_SCORE = 50;
const DEPENDENCY_MIN_SCORE = 60;
const GOVERNANCE_REQUIRED = true;

// ============================================================
// DeploymentCertificationEngine
// ============================================================

export class DeploymentCertificationEngine {
  /**
   * Aggregate all readiness signals and produce a deployment certification.
   *
   * @param governance         Governance compliance signal
   * @param integrity          Meta-learning integrity signal
   * @param intelligenceVerif  Intelligence verification signal
   * @param performance        Performance audit signal
   * @param inventory          Inventory audit signal
   * @param dependency         Dependency audit signal
   * @returns DeploymentCertificationReport
   */
  certify(
    governance: GovernanceComplianceSignal,
    integrity: IntegritySignal,
    intelligenceVerif: IntelligenceVerificationSignal,
    performance: PerformanceSignal,
    inventory: InventorySignal,
    dependency: DependencySignal,
  ): DeploymentCertificationReport {
    const dimensions: CertificationDimension[] = [];
    const blockingFindings: string[] = [];

    // 1. Governance Compliance
    const govPass = governance.compliant && governance.changeClassCompatible;
    dimensions.push({
      name: 'Governance Compliance',
      status: govPass ? 'PASS' : 'FAIL',
      score: governance.compliant ? 100 : 0,
      detail: governance.compliant
        ? `Change class ${governance.changeClass} — compliant. No violations.`
        : `${governance.violationCount} governance violation(s) detected. Change class: ${governance.changeClass}.`,
    });
    if (!govPass) {
      blockingFindings.push('Governance compliance check failed — CLASS_A changes detected or violations present.');
    }

    // 2. Integrity
    const intPass = integrity.acceptable;
    dimensions.push({
      name: 'Meta-Learning Integrity',
      status: intPass ? 'PASS' : 'WARNING',
      score: Math.round(integrity.overallIntegrityScore * 100),
      detail: `Score: ${Math.round(integrity.overallIntegrityScore * 100)}%. ${integrity.unsupportedLearningCount} unsupported claims, ${integrity.traceabilityGaps} traceability gaps.`,
    });
    if (!intPass && integrity.overallIntegrityScore < INTEGRITY_MIN_SCORE) {
      blockingFindings.push(`Integrity score (${Math.round(integrity.overallIntegrityScore * 100)}%) below threshold (${INTEGRITY_MIN_SCORE * 100}%).`);
    }

    // 3. Intelligence Verification
    const ivPass = intelligenceVerif.verified;
    dimensions.push({
      name: 'Intelligence Verification',
      status: ivPass ? 'PASS' : intelligenceVerif.overallPercentage >= INTELLIGENCE_MIN_PERCENTAGE ? 'WARNING' : 'FAIL',
      score: intelligenceVerif.overallPercentage,
      detail: `Status: ${intelligenceVerif.status}. Overall: ${intelligenceVerif.overallPercentage}%.`,
    });
    if (!ivPass && intelligenceVerif.overallPercentage < INTELLIGENCE_MIN_PERCENTAGE) {
      blockingFindings.push(`Intelligence verification score (${intelligenceVerif.overallPercentage}%) below threshold (${INTELLIGENCE_MIN_PERCENTAGE}%).`);
    }

    // 4. Performance Audit
    const perfPass = performance.readinessTier !== 'NOT_READY';
    dimensions.push({
      name: 'Performance Readiness',
      status: performance.readinessTier === 'READY' ? 'PASS' : performance.readinessTier === 'WARNING' ? 'WARNING' : 'FAIL',
      score: performance.performanceScore,
      detail: `Tier: ${performance.readinessTier}. Score: ${performance.performanceScore}. Max recommended sessions: ${performance.maxRecommendedSessions}.`,
    });
    if (!perfPass) {
      blockingFindings.push(`Performance readiness tier is NOT_READY (score: ${performance.performanceScore}).`);
    }

    // 5. Inventory Audit
    const invPass = inventory.utilizationScore >= UTILIZATION_MIN_SCORE;
    dimensions.push({
      name: 'Inventory & Utilization',
      status: invPass ? 'PASS' : 'WARNING',
      score: inventory.utilizationScore,
      detail: `${inventory.totalEngines} engines, ${inventory.orphanedEngines} orphaned. Dashboard coverage: ${inventory.dashboardCoverage}%. Utilization: ${inventory.utilizationScore}%.`,
    });

    // 6. Dependency Audit
    const depPass = dependency.healthy;
    dimensions.push({
      name: 'Dependency Health',
      status: depPass ? 'PASS' : 'WARNING',
      score: dependency.healthScore,
      detail: `Health score: ${dependency.healthScore}. ${dependency.isolatedComponents} isolated, ${dependency.circularDependencyCount} circular dependencies.`,
    });
    if (!depPass && dependency.circularDependencyCount > 0) {
      blockingFindings.push(`Circular dependencies detected (${dependency.circularDependencyCount}).`);
    }

    // Determine overall status
    const failures = dimensions.filter((d) => d.status === 'FAIL').length;
    const warnings = dimensions.filter((d) => d.status === 'WARNING').length;

    let status: CertificationStatus;
    let summary: string;

    if (failures === 0 && warnings === 0) {
      status = 'CERTIFIED_FOR_DEPLOYMENT';
      summary = 'All certification dimensions pass. Platform is certified for deployment.';
    } else if (failures === 0) {
      status = 'DEPLOYMENT_WITH_WARNINGS';
      summary = `${warnings} dimension(s) have warnings. Deployment is permitted with review of warning details.`;
    } else {
      status = 'NOT_CERTIFIED';
      summary = `${failures} dimension(s) failed certification. ${blockingFindings.length} blocking finding(s). Deployment is blocked.`;
    }

    return {
      status,
      dimensions,
      governance,
      integrity,
      intelligenceVerification: intelligenceVerif,
      performance,
      inventory,
      dependency,
      blocked: status === 'NOT_CERTIFIED',
      blockingFindings,
      summary,
      generatedAt: new Date().toISOString(),
    };
  }
}

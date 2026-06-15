// ============================================================
// src/domain/index.ts
//
// Domain layer barrel export.
//
// Re-exports all public types, enums, functions, and utilities
// from the domain sub-modules. Consumers import from this barrel
// rather than individual files.
// ============================================================

export * from './types';
export * from './workflow';
export * from './session';
export * from './scoring';
export * from './validation';
export * from './events';

// WR-3.0 Intelligence Verification
export * from './intelligence-verification';

// WR-6.1 Deployment Certification
export { DeploymentCertificationEngine } from './deployment-certification';
export type {
  CertificationStatus,
  GovernanceComplianceSignal,
  IntegritySignal,
  IntelligenceVerificationSignal,
  PerformanceSignal,
  InventorySignal,
  DependencySignal,
  CertificationDimension,
  DeploymentCertificationReport,
} from './deployment-certification';

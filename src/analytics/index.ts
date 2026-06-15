export { AnalyticsEngine } from './AnalyticsEngine';
export { TrendAnalyzer } from './TrendAnalyzer';
export { BenchmarkEngine } from './BenchmarkEngine';
export { InsightsEngine } from './InsightsEngine';
export { ReportBuilder } from './ReportBuilder';
export { PatternDetector } from './PatternDetector';
export type { DetectedPattern, PatternType, PatternCategory } from './PatternDetector';
export { CoachingInsightGenerator } from './CoachingInsightGenerator';
export type { CoachingStatement } from './CoachingInsightGenerator';
export { WorkflowInsightEngine } from './WorkflowInsightEngine';
export type { WorkflowInsight, InsightCategory, InsightSeverity } from './WorkflowInsightEngine';
export { InsightTrendAnalyzer } from './InsightTrendAnalyzer';
export type { TrendResult, TrendDirection as InsightTrendDirection } from './InsightTrendAnalyzer';
export { SessionBenchmarkEngine } from './SessionBenchmarkEngine';
export type { SessionBenchmarkReport } from './SessionBenchmarkEngine';
export { TraderProgressionAnalytics } from './TraderProgressionAnalytics';
export type { TraderProgressionReport } from './TraderProgressionAnalytics';
export { MentorAlignmentEngine } from './MentorAlignmentEngine';
export type { MentorAlignmentReport } from './MentorAlignmentEngine';
export { InsightValidationEngine } from './InsightValidationEngine';
export type { InsightValidationReport } from './InsightValidationEngine';
export { EvidenceWarehouse } from './EvidenceWarehouse';
export type { EvidenceRecord } from './EvidenceWarehouse';
export type {
  SummaryMetrics,
  TrendData,
  TrendDataPoint,
  TrendDirection,
  BenchmarkData,
  Insight,
  SessionBenchmarkInput,
  AnalyticsReport,
  CategoryPerformance,
} from './types';

export { SessionArchetypeEngine } from './SessionArchetypeEngine';
export type {
  ArchetypeClassification,
  ArchetypeReport,
} from './SessionArchetypeEngine';
export { WorkflowPathAnalytics } from './WorkflowPathAnalytics';
export type {
  WorkflowPathReport,
} from './WorkflowPathAnalytics';
export { ProgressionCurveEngine } from './ProgressionCurveEngine';
export type {
  ProgressionCurveReport,
} from './ProgressionCurveEngine';
export { MentorStabilityAnalytics } from './MentorStabilityAnalytics';
export type {
  MentorStabilityReport,
} from './MentorStabilityAnalytics';export { EvidenceTraceEngine } from './EvidenceTraceEngine';
export type {
  EvidenceTrail,
  EvidenceLink,
  EvidenceTraceReport,
} from './EvidenceTraceEngine';
export { InsightProvenanceEngine } from './InsightProvenanceEngine';
export type {
  ProvenanceRecord,
  ProvenanceReport,
} from './InsightProvenanceEngine';
export { AnalyticsReplayEngine } from './AnalyticsReplayEngine';
export type {
  ReplaySnapshot,
  ReplayComparison,
} from './AnalyticsReplayEngine';
export { PopulationObservatory } from './PopulationObservatory';
export type {
  PopulationReport,
  PhaseCompletionMetrics,
  ArchetypeDistributionItem,
} from './PopulationObservatory';

export { PractitionerValidationEngine } from './PractitionerValidationEngine';
export type {
  PractitionerCohort,
  PractitionerSession,
  CohortMetrics,
  CohortComparison,
  PractitionerValidationReport,
} from './PractitionerValidationEngine';

export { InsightAccuracyEngine } from './InsightAccuracyEngine';
export type {
  ReviewerAssessment,
  InsightAuditRecord,
  InsightAccuracyMetrics,
  InsightAccuracyReport,
} from './InsightAccuracyEngine';

export { ArchetypeStabilityEngine } from './ArchetypeStabilityEngine';
export type {
  ArchetypeSnapshot,
  PractitionerArchetypeHistory,
  ArchetypeTransitionMetrics,
  ArchetypeConsistencyMetrics,
  ArchetypeStabilityReport,
} from './ArchetypeStabilityEngine';

export { ProgressionReliabilityEngine } from './ProgressionReliabilityEngine';
export type {
  ProgressionEvidenceRecord,
  ProgressionReliabilityReport,
  ReliabilityVerdict,
  MetricReliability,
} from './ProgressionReliabilityEngine';

export { BenchmarkDatasetEngine } from './BenchmarkDatasetEngine';
export type {
  BenchmarkTier,
  BenchmarkStatistics,
  BenchmarkIntegrityReport,
  BenchmarkDatasetReport,
} from './BenchmarkDatasetEngine';

export { LongitudinalResearchEngine } from './LongitudinalResearchEngine';
export type {
  TimeWindowChange,
  AdherenceTrendPoint,
  ValidatorFailureTrendPoint,
  CompletionRateTrendPoint,
  ArchetypeMigrationTrendPoint,
  LongitudinalReport,
} from './LongitudinalResearchEngine';
export { CohortEffectivenessEngine } from './CohortEffectivenessEngine';
export type {
  CohortLevel,
  CohortMetrics,
  CohortComparison,
} from './CohortEffectivenessEngine';
export { InterventionMeasurementEngine } from './InterventionMeasurementEngine';
export type {
  InterventionExposure,
  CorrelationDirection,
  ConfidenceLevel,
  CorrelationIndicator,
  InterventionMeasurementReport,
} from './InterventionMeasurementEngine';
export { ResearchDatasetEngine } from './ResearchDatasetEngine';
export type {
  ResearchDatasetVersion,
  ResearchDatasetMetadata,
  ResearchDataset,
} from './ResearchDatasetEngine';
export { PlatformMaturityEngine } from './PlatformMaturityEngine';
export type {
  MaturityTier,
  DimensionScore,
  MaturityReport,
} from './PlatformMaturityEngine';

export { KnowledgeGraphEngine } from './KnowledgeGraphEngine';
export type {
  GraphNode,
  GraphEdge,
  KnowledgeGraphReport,
} from './KnowledgeGraphEngine';
export { InstitutionalMemoryEngine } from './InstitutionalMemoryEngine';
export type {
  MemoryCategory,
  MemoryEvidence,
  MemoryRecord,
  InstitutionalMemoryReport,
} from './InstitutionalMemoryEngine';
export { PatternPersistenceEngine } from './PatternPersistenceEngine';
export type {
  TimeWindow,
  PersistenceMetric,
  RecurringPattern,
  PatternPersistenceReport,
} from './PatternPersistenceEngine';
export { ResearchKnowledgeBase } from './ResearchKnowledgeBase';
export type {
  KnowledgeFinding,
  KnowledgeEvidence,
  KnowledgeSearchResult,
  ResearchKnowledgeBaseReport,
} from './ResearchKnowledgeBase';
export { KnowledgeIntegrityEngine } from './KnowledgeIntegrityEngine';
export type {
  ClaimIntegrity,
  MemoryIntegrity,
  RelationshipIntegrity,
  IntegrityCheckInput,
  ClaimInput,
  MemoryInput,
  RelationshipInput,
  IntegrityReport,
} from './KnowledgeIntegrityEngine';

export { LearningVelocityEngine } from './LearningVelocityEngine';
export type {
  VelocityMetric,
  LearningVelocityReport,
} from './LearningVelocityEngine';
export { KnowledgeEvolutionEngine } from './KnowledgeEvolutionEngine';
export type {
  KnowledgeStatus,
  KnowledgeItem,
  ConfidencePoint,
  ConfidenceProgression,
  KnowledgeEvolutionReport,
} from './KnowledgeEvolutionEngine';
export { OrganizationalIntelligenceEngine } from './OrganizationalIntelligenceEngine';
export type {
  IntelligenceDimension,
  DimensionIntelligenceScore,
  IntelligenceTier,
  OrganizationalIntelligenceReport,
} from './OrganizationalIntelligenceEngine';
export { KnowledgeConflictEngine } from './KnowledgeConflictEngine';
export type {
  ConflictSeverity,
  ConflictCategory,
  ConflictRecord,
  KnowledgeConflictReport,
} from './KnowledgeConflictEngine';
export { MetaLearningIntegrityEngine } from './MetaLearningIntegrityEngine';
export type {
  LearningClaim,
  MemoryEvolutionRecord,
  ReproducibilityRecord,
  ConflictEvidenceLink,
  MetaLearningIntegrityReport,
} from './MetaLearningIntegrityEngine';

export { PlatformInventoryEngine } from './PlatformInventoryEngine';
export type {
  EngineInventoryEntry,
  PlatformInventoryReport,
} from './PlatformInventoryEngine';
export { DependencyGraphEngine } from './DependencyGraphEngine';
export type {
  GraphNode,
  GraphEdge,
  DependencyGraphReport,
} from './DependencyGraphEngine';
export { DashboardConsolidationEngine } from './DashboardConsolidationEngine';
export type {
  DashboardMetric,
  DashboardOverlapEntry,
  OverlapMatrixEntry,
  ConsolidationRecommendation,
  DashboardConsolidationReport,
} from './DashboardConsolidationEngine';
export { PlatformPerformanceEngine } from './PlatformPerformanceEngine';
export type {
  LoadSimulationResult,
  RecomputationHotspot,
  PerformanceReadinessReport,
} from './PlatformPerformanceEngine';
export { FutureRoadmapEngine } from './FutureRoadmapEngine';
export type {
  RoadmapResult,
  RemainingGap,
  DuplicateFunctionality,
  FutureOpportunity,
  ArchitecturalRisk,
  RoadmapRecommendation,
} from './FutureRoadmapEngine';

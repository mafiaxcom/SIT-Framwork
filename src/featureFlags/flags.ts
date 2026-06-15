/**
 * Central feature flag definitions with defaults.
 * Runtime overrides can be injected via context.
 */

export interface FeatureFlags {
  enableAdvancedAnalytics: boolean;
  enableExperimentalUI: boolean;
  enableDiagnosticsPanel: boolean;
  enableAuditLogging: boolean;

  enableGlobalSearch: boolean;
  enableCommandPalette: boolean;
  enableKeyboardShortcuts: boolean;
  enableNavigationHistory: boolean;
  enableRecentActivity: boolean;
  enableFavorites: boolean;
  enableSavedSearches: boolean;
  enableAdvancedFiltering: boolean;

  enableRealityUI: boolean;
}

export const DEFAULT_FLAGS: FeatureFlags = {
  enableAdvancedAnalytics: true,
  enableExperimentalUI: false,
  enableDiagnosticsPanel: false,
  enableAuditLogging: true,

  enableGlobalSearch: true,
  enableCommandPalette: true,
  enableKeyboardShortcuts: true,
  enableNavigationHistory: true,
  enableRecentActivity: true,
  enableFavorites: true,
  enableSavedSearches: true,
  enableAdvancedFiltering: true,
  enableRealityUI: false,
};

export type SearchEntity = 'sessions' | 'scores' | 'analytics' | 'audit' | 'errors';

export interface SearchableItem {
  id: string;
  entity: SearchEntity;
  title: string;
  description: string;
  keywords: string[];
  score: number;
  category?: string;
  timestamp?: string;
  metadata?: Record<string, unknown>;
}

export interface SearchResult {
  item: SearchableItem;
  rank: number;
  matchType: 'exact' | 'fuzzy' | 'partial';
  highlights: string[];
}

export interface SearchQuery {
  text: string;
  entity?: SearchEntity;
  limit?: number;
  minScore?: number;
}

export interface SearchIndexEntry {
  term: string;
  items: Map<string, number>;
}

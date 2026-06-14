import { SearchIndex } from './SearchIndex';
import type { SearchableItem, SearchResult, SearchQuery, SearchEntity } from './SearchTypes';

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[] = new Array(n + 1);
  for (let i = 0; i <= n; i++) dp[i] = i;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] = Math.min(
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
        dp[j] + 1,
        dp[j - 1] + 1,
      );
      prev = temp;
    }
  }
  return dp[n];
}

function computeScore(
  query: string,
  item: SearchableItem,
  exactTerms: Set<string>,
  fuzzyTerms: string[],
): { score: number; matchType: 'exact' | 'fuzzy' | 'partial'; highlights: string[] } {
  const q = query.toLowerCase();
  const fields = [item.title.toLowerCase(), item.description.toLowerCase(), ...item.keywords.map((k) => k.toLowerCase())];
  const highlights: string[] = [];

  // Exact title match
  if (fields[0] === q) {
    return { score: 1.0, matchType: 'exact', highlights: [item.title] };
  }

  // Exact match on any keyword
  for (const kw of item.keywords) {
    if (kw.toLowerCase() === q) {
      return { score: 0.95, matchType: 'exact', highlights: [kw] };
    }
  }

  // Partial match in title
  if (fields[0].includes(q)) {
    highlights.push(item.title);
    return { score: 0.85, matchType: 'partial', highlights };
  }

  // All exact query terms appear in fields
  let allExactTermsFound = true;
  for (const term of exactTerms) {
    const found = fields.some((f) => f.includes(term));
    if (!found) {
      allExactTermsFound = false;
      break;
    }
  }
  if (allExactTermsFound && exactTerms.size > 0) {
    return { score: 0.75, matchType: 'partial', highlights };
  }

  // Fuzzy matches
  let totalFuzzyScore = 0;
  for (const ft of fuzzyTerms) {
    let bestField = Infinity;
    let bestFieldIdx = -1;
    for (let fi = 0; fi < fields.length; fi++) {
      // Token-level fuzzy
      for (const token of fields[fi].split(/\s+/)) {
        if (token.length < 2) continue;
        const dist = levenshtein(ft, token);
        const maxLen = Math.max(ft.length, token.length);
        if (dist < maxLen * 0.4) {
          const fieldScore = 1 - dist / maxLen;
          if (fieldScore < bestField) {
            bestField = fieldScore;
            bestFieldIdx = fi;
          }
        }
      }
      // Substring within field
      if (fields[fi].includes(ft)) {
        bestField = Math.max(bestField, 0.7);
        bestFieldIdx = fi;
      }
    }
    if (bestField < Infinity) {
      totalFuzzyScore += bestField;
      if (bestFieldIdx >= 0 && bestFieldIdx < fields.length) {
        highlights.push(fields[bestFieldIdx]);
      }
    }
  }

  if (fuzzyTerms.length > 0 && totalFuzzyScore > 0) {
    const avg = totalFuzzyScore / fuzzyTerms.length;
    return { score: avg * 0.6, matchType: 'fuzzy', highlights };
  }

  // Score in metadata
  if (item.score > 0) {
    const norm = Math.min(item.score / 100, 1) * 0.3;
    return { score: norm, matchType: 'partial', highlights };
  }

  return { score: 0, matchType: 'partial', highlights: [] };
}

export class SearchEngine {
  private index: SearchIndex;
  private entityIndices: Map<SearchEntity, SearchIndex> = new Map();

  constructor() {
    this.index = new SearchIndex();
  }

  indexItem(item: SearchableItem): void {
    this.index.add(item);
    let entityIdx = this.entityIndices.get(item.entity);
    if (!entityIdx) {
      entityIdx = new SearchIndex();
      this.entityIndices.set(item.entity, entityIdx);
    }
    entityIdx.add(item);
  }

  removeItem(id: string): void {
    const item = this.index.getItem(id);
    if (item) {
      this.index.remove(id);
      const entityIdx = this.entityIndices.get(item.entity);
      if (entityIdx) {
        entityIdx.remove(id);
      }
    }
  }

  rebuild(items: SearchableItem[]): void {
    this.index.rebuild(items);
    this.entityIndices.clear();
    for (const item of items) {
      let entityIdx = this.entityIndices.get(item.entity);
      if (!entityIdx) {
        entityIdx = new SearchIndex();
        this.entityIndices.set(item.entity, entityIdx);
      }
      entityIdx.add(item);
    }
  }

  clear(): void {
    this.index.clear();
    this.entityIndices.clear();
  }

  search(query: SearchQuery): SearchResult[] {
    const q = query.text.trim();
    if (!q) return [];

    const queryTerms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const exactTerms = new Set(queryTerms);
    const fuzzyTerms = queryTerms;

    const source = query.entity ? this.entityIndices.get(query.entity) : null;
    const items = source ? source.getAllItems() : this.index.getAllItems();

    const scored: SearchResult[] = [];

    for (const item of items) {
      const { score, matchType, highlights } = computeScore(q, item, exactTerms, fuzzyTerms);
      if (score > 0 && score >= (query.minScore ?? 0.01)) {
        const existing = scored.find((r) => r.item.id === item.id);
        if (!existing) {
          scored.push({ item, rank: 0, matchType, highlights });
        }
      }
    }

    scored.sort((a, b) => {
      const scoreDiff = b.rank - a.rank || b.item.score - a.item.score;
      return scoreDiff;
    });

    // Re-rank: assign rank position and sort by computed score descending
    const ranked = scored.map((r, i) => {
      const { score } = computeScore(q, r.item, exactTerms, fuzzyTerms);
      return { ...r, rank: score };
    });
    ranked.sort((a, b) => b.rank - a.rank);

    const limit = query.limit ?? 20;
    return ranked.slice(0, limit);
  }

  getIndexedCount(): number {
    return this.index.size;
  }
}

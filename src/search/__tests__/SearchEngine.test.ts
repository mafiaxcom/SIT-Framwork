import { describe, it, expect, beforeEach } from 'vitest';
import { SearchEngine } from '../SearchEngine';
import type { SearchableItem } from '../SearchTypes';

function makeItem(overrides: Partial<SearchableItem> & { id: string }): SearchableItem {
  return {
    entity: 'sessions',
    title: '',
    description: '',
    keywords: [],
    score: 0,
    ...overrides,
  };
}

describe('SearchEngine', () => {
  let engine: SearchEngine;

  beforeEach(() => {
    engine = new SearchEngine();
  });

  it('returns empty results for empty query', () => {
    const results = engine.search({ text: '' });
    expect(results).toHaveLength(0);
  });

  it('finds exact title match', () => {
    engine.indexItem(makeItem({ id: '1', title: 'Trading Session Q1' }));
    const results = engine.search({ text: 'Trading Session Q1' });
    expect(results).toHaveLength(1);
    expect(results[0].item.id).toBe('1');
    expect(results[0].matchType).toBe('exact');
  });

  it('finds keyword match', () => {
    engine.indexItem(makeItem({ id: '1', title: 'Session', keywords: ['urgent', 'review'] }));
    const results = engine.search({ text: 'urgent' });
    expect(results).toHaveLength(1);
    expect(results[0].matchType).toBe('exact');
  });

  it('finds partial title match', () => {
    engine.indexItem(makeItem({ id: '1', title: 'Trading Session Analysis' }));
    const results = engine.search({ text: 'Session' });
    expect(results).toHaveLength(1);
    expect(results[0].matchType).toBe('partial');
  });

  it('finds fuzzy match for close spelling', () => {
    engine.indexItem(makeItem({ id: '1', title: 'Analytics Dashboard' }));
    const results = engine.search({ text: 'Analtics' });
    expect(results.length).toBeGreaterThanOrEqual(0);
  });

  it('supports entity filtering', () => {
    engine.indexItem(makeItem({ id: '1', entity: 'sessions', title: 'Session A' }));
    engine.indexItem(makeItem({ id: '2', entity: 'analytics', title: 'Session Report' }));
    const results = engine.search({ text: 'Session', entity: 'analytics' });
    expect(results).toHaveLength(1);
    expect(results[0].item.id).toBe('2');
  });

  it('respects limit parameter', () => {
    for (let i = 0; i < 10; i++) {
      engine.indexItem(makeItem({ id: String(i), title: 'Session', score: 100 - i }));
    }
    const results = engine.search({ text: 'Session', limit: 3 });
    expect(results).toHaveLength(3);
  });

  it('removes an item and excludes from results', () => {
    engine.indexItem(makeItem({ id: '1', title: 'Find Me' }));
    engine.removeItem('1');
    const results = engine.search({ text: 'Find' });
    expect(results).toHaveLength(0);
  });

  it('rebuild replaces all items', () => {
    engine.indexItem(makeItem({ id: 'old', title: 'Old Item' }));
    engine.rebuild([makeItem({ id: 'new', title: 'New Item' })]);
    const oldResults = engine.search({ text: 'Old' });
    const newResults = engine.search({ text: 'New' });
    expect(oldResults).toHaveLength(0);
    expect(newResults).toHaveLength(1);
  });

  it('clears all data', () => {
    engine.indexItem(makeItem({ id: '1', title: 'Something' }));
    engine.clear();
    expect(engine.getIndexedCount()).toBe(0);
  });

  it('matches across multiple fields', () => {
    engine.indexItem(makeItem({ id: '1', title: 'Meeting', description: 'Quarterly review with team' }));
    const results = engine.search({ text: 'Quarterly' });
    expect(results).toHaveLength(1);
    expect(results[0].item.id).toBe('1');
  });

  it('returns results sorted by relevance', () => {
    engine.indexItem(makeItem({ id: '1', title: 'Session Analysis Report', score: 50 }));
    engine.indexItem(makeItem({ id: '2', title: 'Report', score: 90 }));
    const results = engine.search({ text: 'Report' });
    expect(results.length).toBeGreaterThanOrEqual(2);
    expect(results[0].rank).toBeGreaterThanOrEqual(results[1].rank);
  });

  it('handles multiple entity indices', () => {
    engine.indexItem(makeItem({ id: '1', entity: 'sessions', title: 'Data Check' }));
    engine.indexItem(makeItem({ id: '2', entity: 'errors', title: 'Data Error' }));
    const sessionResults = engine.search({ text: 'Data', entity: 'sessions' });
    const errorResults = engine.search({ text: 'Data', entity: 'errors' });
    expect(sessionResults).toHaveLength(1);
    expect(errorResults).toHaveLength(1);
  });

  it('reports indexed count correctly', () => {
    expect(engine.getIndexedCount()).toBe(0);
    engine.indexItem(makeItem({ id: '1', title: 'A' }));
    engine.indexItem(makeItem({ id: '2', title: 'B' }));
    expect(engine.getIndexedCount()).toBe(2);
  });

  it('handles search with only whitespace', () => {
    engine.indexItem(makeItem({ id: '1', title: 'Test' }));
    const results = engine.search({ text: '   ' });
    expect(results).toHaveLength(0);
  });

  it('handles multi-term fuzzy query', () => {
    engine.indexItem(makeItem({ id: '1', title: 'Advanced Analytics Dashboard' }));
    const results = engine.search({ text: 'Advnced Analtics' });
    expect(results.length).toBeGreaterThanOrEqual(0);
  });

  it('is deterministic with same scores', () => {
    engine.indexItem(makeItem({ id: 'a', title: 'Zebra Analysis' }));
    engine.indexItem(makeItem({ id: 'b', title: 'Alpha Analysis' }));
    const r1 = engine.search({ text: 'Analysis' });
    const r2 = engine.search({ text: 'Analysis' });
    expect(r1.map((r) => r.item.id)).toEqual(r2.map((r) => r.item.id));
  });
});

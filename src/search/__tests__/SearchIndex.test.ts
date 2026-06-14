import { describe, it, expect, beforeEach } from 'vitest';
import { SearchIndex } from '../SearchIndex';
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

describe('SearchIndex', () => {
  let index: SearchIndex;

  beforeEach(() => {
    index = new SearchIndex();
  });

  it('starts empty', () => {
    expect(index.size).toBe(0);
  });

  it('adds a single item', () => {
    index.add(makeItem({ id: '1', title: 'hello world', keywords: ['test'] }));
    expect(index.size).toBe(1);
  });

  it('finds item by token', () => {
    index.add(makeItem({ id: '1', title: 'hello world', keywords: [] }));
    const result = index.lookup('hello');
    expect(result).not.toBeNull();
    expect(result!.has('1')).toBe(true);
  });

  it('finds item by ngram prefix', () => {
    index.add(makeItem({ id: '1', title: 'testing', keywords: [] }));
    const result = index.lookup('test');
    expect(result).not.toBeNull();
    expect(result!.has('1')).toBe(true);
  });

  it('finds item by keyword', () => {
    index.add(makeItem({ id: '1', title: 'foo', keywords: ['bar', 'baz'] }));
    const result = index.lookup('bar');
    expect(result).not.toBeNull();
    expect(result!.has('1')).toBe(true);
  });

  it('removes an item', () => {
    index.add(makeItem({ id: '1', title: 'hello world' }));
    index.remove('1');
    expect(index.size).toBe(0);
    expect(index.lookup('hello')).toBeNull();
  });

  it('removes item and cleans up term entries', () => {
    index.add(makeItem({ id: '1', title: 'unique_term_xyz' }));
    expect(index.lookup('unique_term_xyz')).not.toBeNull();
    index.remove('1');
    expect(index.lookup('unique_term_xyz')).toBeNull();
  });

  it('returns null for unknown term', () => {
    expect(index.lookup('nonexistent')).toBeNull();
  });

  it('clears all entries', () => {
    index.add(makeItem({ id: '1', title: 'hello' }));
    index.add(makeItem({ id: '2', title: 'world' }));
    index.clear();
    expect(index.size).toBe(0);
    expect(index.lookup('hello')).toBeNull();
  });

  it('rebuilds from items', () => {
    const items = [
      makeItem({ id: '1', title: 'foo' }),
      makeItem({ id: '2', title: 'bar' }),
    ];
    index.rebuild(items);
    expect(index.size).toBe(2);
    expect(index.lookup('foo')).not.toBeNull();
    expect(index.lookup('bar')).not.toBeNull();
  });

  it('reports dirty state after add', () => {
    expect(index.isDirty).toBe(false);
    index.add(makeItem({ id: '1', title: 'test' }));
    expect(index.isDirty).toBe(true);
  });

  it('marks clean', () => {
    index.add(makeItem({ id: '1', title: 'test' }));
    index.markClean();
    expect(index.isDirty).toBe(false);
  });

  it('reports dirty after remove', () => {
    index.add(makeItem({ id: '1', title: 'test' }));
    index.markClean();
    index.remove('1');
    expect(index.isDirty).toBe(true);
  });

  it('gets item by id', () => {
    const item = makeItem({ id: '1', title: 'test' });
    index.add(item);
    expect(index.getItem('1')).toEqual(item);
  });

  it('returns undefined for unknown item', () => {
    expect(index.getItem('unknown')).toBeUndefined();
  });

  it('handles duplicate adds gracefully', () => {
    const item = makeItem({ id: '1', title: 'dup' });
    index.add(item);
    index.add(item);
    expect(index.size).toBe(1);
  });

  it('is case insensitive', () => {
    index.add(makeItem({ id: '1', title: 'HelloWorld' }));
    expect(index.lookup('helloworld')).not.toBeNull();
    expect(index.lookup('HELLOWORLD')).not.toBeNull();
  });

  it('ignores special characters in tokenization', () => {
    index.add(makeItem({ id: '1', title: 'hello-world_test!@#' }));
    expect(index.lookup('hello')).not.toBeNull();
  });
});

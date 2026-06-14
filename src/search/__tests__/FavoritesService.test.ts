import { describe, it, expect, beforeEach } from 'vitest';
import { FavoritesService } from '../FavoritesService';

describe('FavoritesService', () => {
  let service: FavoritesService;

  beforeEach(() => {
    // Clear any existing instance and create fresh
    const instance = FavoritesService.getInstance();
    instance.clear();
    service = FavoritesService.getInstance();
  });

  it('starts empty', () => {
    expect(service.count).toBe(0);
  });

  it('adds a favorite', () => {
    service.add('sess-1', 'sessions', 'Q1 Trading Session');
    expect(service.count).toBe(1);
    expect(service.isFavorite('sess-1')).toBe(true);
  });

  it('does not add duplicate', () => {
    service.add('sess-1', 'sessions', 'Q1 Trading Session');
    service.add('sess-1', 'sessions', 'Q1 Trading Session');
    expect(service.count).toBe(1);
  });

  it('removes a favorite', () => {
    service.add('sess-1', 'sessions', 'Test');
    service.remove('sess-1');
    expect(service.count).toBe(0);
    expect(service.isFavorite('sess-1')).toBe(false);
  });

  it('toggles a favorite on and off', () => {
    const added = service.toggle('sess-1', 'sessions', 'Test');
    expect(added).toBe(true);
    expect(service.isFavorite('sess-1')).toBe(true);

    const removed = service.toggle('sess-1', 'sessions', 'Test');
    expect(removed).toBe(false);
    expect(service.isFavorite('sess-1')).toBe(false);
  });

  it('gets all favorites', () => {
    service.add('a', 'sessions', 'A');
    service.add('b', 'analytics', 'B');
    const all = service.getAll();
    expect(all).toHaveLength(2);
  });

  it('filters by entity', () => {
    service.add('a', 'sessions', 'A');
    service.add('b', 'analytics', 'B');
    const sessions = service.getByEntity('sessions');
    expect(sessions).toHaveLength(1);
    expect(sessions[0].id).toBe('a');
  });

  it('clears all favorites', () => {
    service.add('a', 'sessions', 'A');
    service.add('b', 'analytics', 'B');
    service.clear();
    expect(service.count).toBe(0);
  });

  it('reports isFavorite correctly', () => {
    expect(service.isFavorite('nonexistent')).toBe(false);
    service.add('x', 'sessions', 'X');
    expect(service.isFavorite('x')).toBe(true);
  });

  it('notifies on update', () => {
    let called = 0;
    const unsub = service.onUpdate(() => called++);
    service.add('a', 'sessions', 'A');
    expect(called).toBe(1);
    service.remove('a');
    expect(called).toBe(2);
    unsub();
    service.add('b', 'sessions', 'B');
    expect(called).toBe(2);
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import { SavedSearchesService } from '../SavedSearchesService';

describe('SavedSearchesService', () => {
  let service: SavedSearchesService;

  beforeEach(() => {
    const instance = SavedSearchesService.getInstance();
    instance.clear();
    service = SavedSearchesService.getInstance();
  });

  it('starts empty', () => {
    expect(service.count).toBe(0);
  });

  it('saves a search', () => {
    const entry = service.save('My Search', { text: 'test query' });
    expect(service.count).toBe(1);
    expect(entry.name).toBe('My Search');
    expect(entry.query.text).toBe('test query');
    expect(entry.pinned).toBe(false);
    expect(entry.id).toBeTruthy();
  });

  it('gets a saved search by id', () => {
    const entry = service.save('Test', { text: 'query' });
    const found = service.get(entry.id);
    expect(found).toBeDefined();
    expect(found!.name).toBe('Test');
  });

  it('returns undefined for unknown id', () => {
    expect(service.get('unknown')).toBeUndefined();
  });

  it('gets all saved searches', () => {
    service.save('A', { text: 'a' });
    service.save('B', { text: 'b' });
    expect(service.getAll()).toHaveLength(2);
  });

  it('updates a saved search', () => {
    const entry = service.save('Old', { text: 'old' });
    service.update(entry.id, { name: 'New', pinned: true });
    const updated = service.get(entry.id)!;
    expect(updated.name).toBe('New');
    expect(updated.pinned).toBe(true);
  });

  it('removes a saved search', () => {
    const entry = service.save('Test', { text: 'q' });
    service.remove(entry.id);
    expect(service.count).toBe(0);
  });

  it('gets pinned searches', () => {
    service.save('A', { text: 'a' });
    const b = service.save('B', { text: 'b' });
    service.update(b.id, { pinned: true });
    const pinned = service.getPinned();
    expect(pinned).toHaveLength(1);
    expect(pinned[0].name).toBe('B');
  });

  it('notifies on update', () => {
    let called = 0;
    const unsub = service.onUpdate(() => called++);
    service.save('S', { text: 'q' });
    expect(called).toBe(1);
    unsub();
    service.save('S2', { text: 'q2' });
    expect(called).toBe(1);
  });
});

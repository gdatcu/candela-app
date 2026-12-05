import { describe, expect, it } from 'vitest';
import {
  clampFontSize,
  DEFAULT_PREFERENCES,
  exportAllCandelaData,
  hashLocalPin,
  importAllCandelaData,
  loadBookmarks,
  loadConfessionState,
  loadPomelnic,
  loadPreferences,
  loadReadingProgress,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  removeBookmark,
  saveConfessionState,
  savePomelnic,
  savePreferences,
  saveReadingProgress,
  toggleFavoritePrayer,
  upsertBookmark,
} from './localStore';

describe('localStore service', () => {
  it('clamps font size strictly within accessible bounds', () => {
    expect(clampFontSize(5)).toBe(MIN_FONT_SIZE);
    expect(clampFontSize(100)).toBe(MAX_FONT_SIZE);
    expect(clampFontSize(20.4)).toBe(20);
  });

  it('saves, loads, and toggles favorite prayers in preferences', () => {
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);

    const updated = { ...DEFAULT_PREFERENCES, theme: 'nocturn' as const, fontSize: 22 };
    savePreferences(updated);
    expect(loadPreferences().theme).toBe('nocturn');
    expect(loadPreferences().fontSize).toBe(22);

    const withFav = toggleFavoritePrayer(loadPreferences(), 'tatal-nostru');
    expect(withFav.favoritePrayerIds).toContain('tatal-nostru');

    const withoutFav = toggleFavoritePrayer(withFav, 'tatal-nostru');
    expect(withoutFav.favoritePrayerIds).not.toContain('tatal-nostru');
  });

  it('manages Bible bookmarks and reading progress', () => {
    let list = loadBookmarks();
    expect(list).toEqual([]);

    list = upsertBookmark(list, {
      bookId: 'ioan',
      bookName: 'Evanghelia după Ioan',
      chapter: 1,
      verse: 1,
      text: 'La început era Cuvântul',
      note: 'Verset de temelie',
    });
    expect(list).toHaveLength(1);
    expect(loadBookmarks()[0].note).toBe('Verset de temelie');

    // Update existing bookmark in place
    list = upsertBookmark(list, {
      bookId: 'ioan',
      bookName: 'Evanghelia după Ioan',
      chapter: 1,
      verse: 1,
      text: 'La început era Cuvântul',
      note: 'Notă actualizată',
    });
    expect(list).toHaveLength(1);
    expect(loadBookmarks()[0].note).toBe('Notă actualizată');

    list = removeBookmark(list, list[0].id);
    expect(loadBookmarks()).toHaveLength(0);

    saveReadingProgress({
      bookId: 'psalmi',
      bookName: 'Psalmii',
      chapter: 50,
      updatedAt: '2026-12-05T12:00:00Z',
    });
    expect(loadReadingProgress()?.chapter).toBe(50);
  });

  it('persists Pomelnic, Confession state, and deterministic PIN hashes', async () => {
    savePomelnic([
      { id: 'p1', name: 'Ioan', group: 'vii', order: 0 },
      { id: 'p2', name: 'Maria', group: 'adormiti', order: 1 },
    ]);
    expect(loadPomelnic()).toHaveLength(2);

    const hashA = await hashLocalPin('1234');
    const hashB = await hashLocalPin('1234');
    const hashC = await hashLocalPin('5678');
    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashC);
    expect(hashA).not.toContain('1234');

    saveConfessionState({
      checkedIds: ['item-1'],
      customNotes: 'Notă privată',
      pinHash: hashA,
      updatedAt: '',
    });
    const loadedConf = loadConfessionState();
    expect(loadedConf.checkedIds).toEqual(['item-1']);
    expect(loadedConf.pinHash).toBe(hashA);
  });

  it('exports and restores a full Candela JSON backup and rejects invalid files', () => {
    savePreferences({ ...DEFAULT_PREFERENCES, theme: 'nocturn', fontSize: 24 });
    savePomelnic([{ id: 'p1', name: 'Gheorghe', group: 'vii', order: 0 }]);

    const exported = exportAllCandelaData();
    localStorage.clear();
    expect(loadPomelnic()).toHaveLength(0);

    const result = importAllCandelaData(exported);
    expect(result.ok).toBe(true);
    expect(loadPreferences().theme).toBe('nocturn');
    expect(loadPomelnic()[0].name).toBe('Gheorghe');

    expect(importAllCandelaData('{"app":"Other"}').ok).toBe(false);
    expect(importAllCandelaData('not valid json').ok).toBe(false);
  });

  it('recovers gracefully from corrupted localStorage entries', () => {
    localStorage.setItem('candela_preferences_v1', '{broken-json');
    localStorage.setItem('candela_pomelnic_v1', '{"version":1,"data":"not-an-array"}');
    localStorage.setItem('candela_confession_v1', 'null');

    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
    expect(loadPomelnic()).toEqual([]);
    expect(loadConfessionState().checkedIds).toEqual([]);
  });
});

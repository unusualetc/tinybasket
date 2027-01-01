import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  clearSessionSnapshot,
  createActionId,
  normalizeSlideStep,
  patchSlideStatesMap,
  readSessionSnapshot,
  sanitizeSlideStates,
  writeSessionSnapshot,
  type PresenterSessionSnapshot,
} from '../src/portfolio/presenterSync';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => {
      map.clear();
    },
  };
}

describe('Interactive Presenter View semantic sync helpers', () => {
  it('patches slide state map immutably and clones JSON values safely', () => {
    const prev = {
      'slide-03': { selectedChannelId: 'tiktok-shop' },
    };

    const next = patchSlideStatesMap(prev, 'slide-03', 'selectedChannelId', 'blog');
    assert.notEqual(next, prev);
    assert.equal(prev['slide-03'].selectedChannelId, 'tiktok-shop');
    assert.equal(next['slide-03'].selectedChannelId, 'blog');

    // No-op when identical value
    const same = patchSlideStatesMap(next, 'slide-03', 'selectedChannelId', 'blog');
    assert.equal(same, next);

    // Array isolation (e.g., Bundle Strategy prices)
    const arr = ['45000', '48000'];
    const withArr = patchSlideStatesMap(next, 'slide-15', 'prices', arr);
    arr[0] = '99999';
    assert.deepEqual(withArr['slide-15'].prices, ['45000', '48000']);

    // Delete key on undefined
    const deleted = patchSlideStatesMap(withArr, 'slide-03', 'selectedChannelId', undefined);
    assert.equal('selectedChannelId' in deleted['slide-03'], false);
  });

  it('sanitizes malformed slideStates maps safely', () => {
    const sanitized = sanitizeSlideStates({
      'slide-05': { selectedPersonaId: 'sari', ignoredFn: () => {}, undef: undefined },
      badSlide: 'not-an-object',
      emptySlide: {},
      arraySlide: ['x'],
    });

    assert.deepEqual(sanitized, {
      'slide-05': { selectedPersonaId: 'sari' },
    });
    assert.deepEqual(sanitizeSlideStates(null), {});
    assert.deepEqual(sanitizeSlideStates(['bad']), {});
  });

  it('round-trips full snapshot including slideStates, slideStep, and lightbox payload', () => {
    const prevWindow = (globalThis as { window?: unknown }).window;
    const storage = createMemoryStorage();
    (globalThis as { window?: unknown }).window = { localStorage: storage };

    try {
      const sessionId = 'sb-test-sync';
      const snap: PresenterSessionSnapshot = {
        sessionId,
        slideIndex: 20,
        slideStep: 2,
        chapterId: 'chapter-4',
        blackScreen: false,
        replayEpoch: 7,
        slideStates: {
          'slide-13': { ledgerOpen: true },
          'slide-15': { bundleId: 'bundle-a', tier: '125g' },
          'slide-live-journey': { selectedSessionId: 'ses-123' },
        },
        lightbox: {
          tier: 'verified',
          title: 'Bukti Screenshot',
          subtitle: 'Verified evidence',
          bodyParagraphs: ['Detail bukti terverifikasi.'],
        },
        seq: 42,
        updatedAt: 1700000000000,
      };

      writeSessionSnapshot(snap);
      const restored = readSessionSnapshot(sessionId);
      assert.ok(restored);
      assert.equal(restored.slideIndex, 20);
      assert.equal(restored.slideStep, 2);
      assert.equal(restored.seq, 42);
      assert.equal(restored.blackScreen, false);
      assert.deepEqual(restored.slideStates, snap.slideStates);
      assert.deepEqual(restored.lightbox, snap.lightbox);

      clearSessionSnapshot(sessionId);
      assert.equal(readSessionSnapshot(sessionId), null);
    } finally {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  });

  it('normalizes internal steps and generates unique action IDs', () => {
    assert.equal(normalizeSlideStep('slide-13', -2), 0);
    assert.equal(normalizeSlideStep('slide-13', 2), 2);
    assert.equal(normalizeSlideStep('slide-13', 99), 3);
    assert.equal(normalizeSlideStep('slide-01', 2), 0);

    const a1 = createActionId('replay');
    const a2 = createActionId('replay');
    assert.ok(a1.startsWith('replay-'));
    assert.notEqual(a1, a2);
  });
});

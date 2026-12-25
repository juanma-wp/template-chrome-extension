import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import {
  clearReadPages,
  getReadPages,
  getSettings,
  markPageRead,
  setSettings,
} from '../src/utils/storage';

describe('storage helpers', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('returns default settings when storage is empty', async () => {
    await expect(getSettings()).resolves.toEqual({ enabled: true });
  });

  it('persists the enabled flag', async () => {
    await setSettings({ enabled: false });
    await expect(getSettings()).resolves.toEqual({ enabled: false });
  });

  it('stores unique read pages newest first', async () => {
    await markPageRead('https://example.com/a', 'A');
    await markPageRead('https://example.com/b', 'B');
    await markPageRead('https://example.com/a', 'A again');

    const pages = await getReadPages();
    expect(pages.map((page) => page.url)).toEqual([
      'https://example.com/a',
      'https://example.com/b',
    ]);
    expect(pages[0]?.title).toBe('A again');
  });

  it('clears saved pages', async () => {
    await markPageRead('https://example.com/a', 'A');
    await clearReadPages();
    await expect(getReadPages()).resolves.toEqual([]);
  });
});

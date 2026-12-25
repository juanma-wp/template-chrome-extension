import { MAX_READ_PAGES, STORAGE_KEYS } from './constants';

export type Settings = {
  enabled: boolean;
};

export type ReadPage = {
  url: string;
  title: string;
  readAt: string;
};

export const DEFAULT_SETTINGS: Settings = {
  enabled: true,
};

function isSettings(value: unknown): value is Settings {
  return (
    typeof value === 'object' &&
    value !== null &&
    'enabled' in value &&
    typeof value.enabled === 'boolean'
  );
}

function isReadPage(value: unknown): value is ReadPage {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const page = value as Record<string, unknown>;
  return (
    typeof page.url === 'string' &&
    typeof page.title === 'string' &&
    typeof page.readAt === 'string'
  );
}

export async function getSettings(): Promise<Settings> {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.settings);
  const value = stored[STORAGE_KEYS.settings];
  return isSettings(value) ? value : { ...DEFAULT_SETTINGS };
}

export async function setSettings(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.settings]: settings });
}

export async function getReadPages(): Promise<ReadPage[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.readPages);
  const value = stored[STORAGE_KEYS.readPages];
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(isReadPage);
}

let writeChain = Promise.resolve();

async function markPageReadUnlocked(url: string, title: string): Promise<ReadPage[]> {
  const pages = await getReadPages();
  const next: ReadPage[] = [
    { url, title, readAt: new Date().toISOString() },
    ...pages.filter((page) => page.url !== url),
  ].slice(0, MAX_READ_PAGES);
  await chrome.storage.local.set({ [STORAGE_KEYS.readPages]: next });
  return next;
}

export async function markPageRead(url: string, title: string): Promise<ReadPage[]> {
  const run = writeChain.then(() => markPageReadUnlocked(url, title));
  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function clearReadPages(): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.readPages]: [] });
}

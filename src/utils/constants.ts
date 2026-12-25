/** Sample host used by the template content script. Replace after init. */
export const SAMPLE_MATCH_PATTERN = 'https://example.com/*';
export const SAMPLE_ORIGIN = 'https://example.com';

export const STORAGE_KEYS = {
  settings: 'settings',
  readPages: 'readPages',
} as const;

export const MAX_TITLE_LENGTH = 200;
export const MAX_URL_LENGTH = 2048;
export const MAX_READ_PAGES = 200;

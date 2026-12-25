import { SAMPLE_ORIGIN } from './constants';

export type ExtensionMessage =
  | { type: 'GET_STATE' }
  | { type: 'SET_ENABLED'; enabled: boolean }
  | { type: 'MARK_PAGE_READ'; url: string; title: string }
  | { type: 'GET_READ_PAGES' }
  | { type: 'CLEAR_READ_PAGES' };

export type MessageValidation =
  { ok: true; message: ExtensionMessage } | { ok: false; error: string };

const MESSAGE_TYPES = new Set([
  'GET_STATE',
  'SET_ENABLED',
  'MARK_PAGE_READ',
  'GET_READ_PAGES',
  'CLEAR_READ_PAGES',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isAllowedPageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.origin === SAMPLE_ORIGIN && parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeTitle(title: string): string {
  let cleaned = '';
  for (const char of title) {
    const code = char.charCodeAt(0);
    if (code >= 32 && code !== 127) {
      cleaned += char;
    }
  }
  return cleaned.trim().slice(0, 200);
}

export function parseMessage(raw: unknown): MessageValidation {
  if (!isRecord(raw) || typeof raw.type !== 'string') {
    return { ok: false, error: 'Message must be an object with a type.' };
  }

  if (!MESSAGE_TYPES.has(raw.type)) {
    return { ok: false, error: `Unknown message type: ${raw.type}` };
  }

  switch (raw.type) {
    case 'GET_STATE':
    case 'GET_READ_PAGES':
    case 'CLEAR_READ_PAGES':
      return { ok: true, message: { type: raw.type } };
    case 'SET_ENABLED':
      if (typeof raw.enabled !== 'boolean') {
        return { ok: false, error: 'SET_ENABLED requires a boolean enabled flag.' };
      }
      return { ok: true, message: { type: 'SET_ENABLED', enabled: raw.enabled } };
    case 'MARK_PAGE_READ': {
      if (typeof raw.url !== 'string' || typeof raw.title !== 'string') {
        return { ok: false, error: 'MARK_PAGE_READ requires string url and title.' };
      }
      if (!isAllowedPageUrl(raw.url)) {
        return { ok: false, error: 'MARK_PAGE_READ url is not an allowed page.' };
      }
      return {
        ok: true,
        message: {
          type: 'MARK_PAGE_READ',
          url: raw.url,
          title: sanitizeTitle(raw.title),
        },
      };
    }
    default:
      return { ok: false, error: 'Unhandled message type.' };
  }
}

export function isTrustedSender(
  sender: { id?: string; url?: string; tab?: { id?: number } },
  runtimeId: string,
): boolean {
  if (sender.id !== runtimeId) {
    return false;
  }

  // Extension pages stay trusted even when opened in a tab (Playwright, options).
  if (
    typeof sender.url === 'string' &&
    sender.url.startsWith(`chrome-extension://${runtimeId}/`)
  ) {
    return true;
  }

  return (
    sender.tab?.id !== undefined &&
    typeof sender.url === 'string' &&
    isAllowedPageUrl(sender.url)
  );
}

import { describe, expect, it } from 'vitest';
import {
  getSenderKind,
  isAllowedPageUrl,
  isMessageAllowedForSender,
  isTrustedSender,
  parseMessage,
  sanitizeTitle,
} from '../src/utils/messages';

describe('parseMessage', () => {
  it('accepts a well-formed GET_STATE message', () => {
    expect(parseMessage({ type: 'GET_STATE' })).toEqual({
      ok: true,
      message: { type: 'GET_STATE' },
    });
  });

  it('rejects unknown types and non-objects', () => {
    expect(parseMessage(null).ok).toBe(false);
    expect(parseMessage({ type: 'DROP_TABLE' }).ok).toBe(false);
    expect(parseMessage({ type: 'SET_ENABLED', enabled: 'yes' }).ok).toBe(false);
  });

  it('rejects MARK_PAGE_READ for hosts outside the allowlist', () => {
    const result = parseMessage({
      type: 'MARK_PAGE_READ',
      url: 'https://evil.example/*',
      title: 'Nope',
    });
    expect(result.ok).toBe(false);
  });

  it('sanitizes titles on MARK_PAGE_READ', () => {
    const result = parseMessage({
      type: 'MARK_PAGE_READ',
      url: 'https://example.com/docs',
      title: '  Hello\u0000 world  ',
    });
    expect(result).toEqual({
      ok: true,
      message: {
        type: 'MARK_PAGE_READ',
        url: 'https://example.com/docs',
        title: 'Hello world',
      },
    });
  });
});

describe('sender and URL checks', () => {
  it('allows https example.com URLs only', () => {
    expect(isAllowedPageUrl('https://example.com/a')).toBe(true);
    expect(isAllowedPageUrl('http://example.com/a')).toBe(false);
    expect(isAllowedPageUrl('https://example.org/a')).toBe(false);
    expect(isAllowedPageUrl('https://user:pass@example.com/a')).toBe(false);
  });

  it('strips control characters from titles', () => {
    expect(sanitizeTitle('A\nB')).toBe('AB');
  });

  it('trusts extension pages and matching content scripts from this runtime', () => {
    expect(
      isTrustedSender({ id: 'abc', url: 'chrome-extension://abc/popup.html' }, 'abc'),
    ).toBe(true);
    expect(
      isTrustedSender(
        {
          id: 'abc',
          url: 'chrome-extension://abc/options.html',
          tab: { id: 7 },
        },
        'abc',
      ),
    ).toBe(true);
    expect(
      isTrustedSender(
        { id: 'abc', url: 'https://example.com/docs', tab: { id: 1 } },
        'abc',
      ),
    ).toBe(true);
    expect(
      isTrustedSender({ id: 'other', url: 'chrome-extension://abc/popup.html' }, 'abc'),
    ).toBe(false);
    expect(
      isTrustedSender({ id: 'abc', url: 'https://evil.test/', tab: { id: 1 } }, 'abc'),
    ).toBe(false);
  });

  it('limits content scripts to read-only and mark-as-read messages', () => {
    expect(
      getSenderKind(
        { id: 'abc', url: 'https://example.com/docs', tab: { id: 1 } },
        'abc',
      ),
    ).toBe('content-script');
    expect(isMessageAllowedForSender('content-script', 'GET_STATE')).toBe(true);
    expect(isMessageAllowedForSender('content-script', 'MARK_PAGE_READ')).toBe(true);
    expect(isMessageAllowedForSender('content-script', 'CLEAR_READ_PAGES')).toBe(false);
    expect(isMessageAllowedForSender('content-script', 'SET_ENABLED')).toBe(false);
    expect(isMessageAllowedForSender('extension-page', 'CLEAR_READ_PAGES')).toBe(true);
  });
});

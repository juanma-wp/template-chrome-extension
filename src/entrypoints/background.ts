import { defineBackground } from '#imports';
import { isTrustedSender, parseMessage } from '../utils/messages';
import {
  clearReadPages,
  getReadPages,
  getSettings,
  markPageRead,
  setSettings,
} from '../utils/storage';

export default defineBackground(() => {
  chrome.runtime.onInstalled.addListener(() => {
    void getSettings();
  });

  chrome.runtime.onMessage.addListener((raw, sender, sendResponse) => {
    void handleMessage(raw, sender)
      .then(sendResponse)
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Unknown error';
        sendResponse({ ok: false, error: message });
      });
    return true;
  });
});

async function handleMessage(
  raw: unknown,
  sender: chrome.runtime.MessageSender,
): Promise<unknown> {
  if (!isTrustedSender(sender, chrome.runtime.id)) {
    return { ok: false, error: 'Untrusted sender.' };
  }

  const parsed = parseMessage(raw);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  switch (parsed.message.type) {
    case 'GET_STATE': {
      const [settings, pages] = await Promise.all([getSettings(), getReadPages()]);
      return { ok: true, settings, readCount: pages.length };
    }
    case 'SET_ENABLED': {
      await setSettings({ enabled: parsed.message.enabled });
      return { ok: true };
    }
    case 'MARK_PAGE_READ': {
      const pages = await markPageRead(parsed.message.url, parsed.message.title);
      return { ok: true, readCount: pages.length };
    }
    case 'GET_READ_PAGES': {
      return { ok: true, pages: await getReadPages() };
    }
    case 'CLEAR_READ_PAGES': {
      await clearReadPages();
      return { ok: true };
    }
  }
}

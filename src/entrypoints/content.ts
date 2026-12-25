import { defineContentScript } from '#imports';
import { SAMPLE_MATCH_PATTERN } from '../utils/constants';
import { el, sendMessage } from '../utils/dom';

const PANEL_ID = 'chrome-extension-template-panel';

export default defineContentScript({
  matches: [SAMPLE_MATCH_PATTERN],
  runAt: 'document_idle',
  async main() {
    const state = await sendMessage<{
      ok: boolean;
      settings?: { enabled: boolean };
    }>({ type: 'GET_STATE' });

    if (!state.ok || !state.settings?.enabled) {
      return;
    }

    if (document.getElementById(PANEL_ID)) {
      return;
    }

    const panel = el('aside', {
      className: 'cet-panel',
      attrs: { id: PANEL_ID, role: 'complementary' },
    });
    const heading = el('strong', { text: 'Page helper' });
    const status = el('p', { text: 'This page is not marked as read.' });
    const button = el('button', {
      text: 'Mark as read',
      attrs: { type: 'button' },
    });

    button.addEventListener('click', () => {
      void sendMessage<{ ok: boolean }>({
        type: 'MARK_PAGE_READ',
        url: location.href,
        title: document.title,
      }).then((result) => {
        status.textContent = result.ok
          ? 'Saved to local extension storage.'
          : 'Could not save this page.';
      });
    });

    panel.append(heading, status, button);
    document.body.append(panel);
    injectStyles();
  },
});

function injectStyles(): void {
  const style = document.createElement('style');
  style.textContent = `
    #${PANEL_ID} {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 2147483646;
      max-width: 240px;
      padding: 12px;
      border: 1px solid #1f4b3a;
      border-radius: 8px;
      background: #f4fbf7;
      color: #123;
      font: 13px/1.4 system-ui, sans-serif;
      box-shadow: 0 8px 24px rgb(0 0 0 / 12%);
    }
    #${PANEL_ID} p { margin: 8px 0; }
    #${PANEL_ID} button {
      cursor: pointer;
      border: 0;
      border-radius: 6px;
      padding: 6px 10px;
      background: #1f4b3a;
      color: #fff;
    }
  `;
  document.documentElement.append(style);
}

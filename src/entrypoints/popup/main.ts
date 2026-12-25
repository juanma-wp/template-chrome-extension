import '../../assets/ui.css';
import { clearElement, el, sendMessage } from '../../utils/dom';

type StateResponse = {
  ok: boolean;
  settings?: { enabled: boolean };
  readCount?: number;
};

const root = document.querySelector('#app');
if (!(root instanceof HTMLElement)) {
  throw new Error('Popup root element is missing.');
}
const app = root;

async function render(): Promise<void> {
  const state = await sendMessage<StateResponse>({ type: 'GET_STATE' });
  clearElement(app);

  const heading = el('h1', { text: '{{EXTENSION_NAME}}' });
  const summary = el('p', {
    text: state.ok
      ? `${state.settings?.enabled ? 'Enabled' : 'Disabled'} · ${state.readCount ?? 0} saved page(s)`
      : 'Could not load extension state.',
  });

  const toggle = el('button', {
    text: state.settings?.enabled ? 'Disable' : 'Enable',
    attrs: { type: 'button' },
  });
  toggle.addEventListener('click', () => {
    void sendMessage({
      type: 'SET_ENABLED',
      enabled: !state.settings?.enabled,
    }).then(() => render());
  });

  const openOptions = el('button', {
    text: 'Options',
    attrs: { type: 'button' },
  });
  openOptions.addEventListener('click', () => {
    void chrome.runtime.openOptionsPage();
  });

  const openPanel = el('button', {
    text: 'Side panel',
    attrs: { type: 'button' },
  });
  openPanel.addEventListener('click', () => {
    void chrome.windows.getCurrent().then((window) => {
      if (window.id !== undefined) {
        void chrome.sidePanel.open({ windowId: window.id });
      }
    });
  });

  const actions = el('div', { className: 'row' });
  actions.append(toggle, openOptions, openPanel);
  app.append(heading, summary, actions);
}

void render();

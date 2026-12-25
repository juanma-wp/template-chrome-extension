import '../../assets/ui.css';
import { clearElement, el, sendMessage } from '../../utils/dom';

type StateResponse = {
  ok: boolean;
  settings?: { enabled: boolean };
};

const root = document.querySelector('#app');
if (!(root instanceof HTMLElement)) {
  throw new Error('Options root element is missing.');
}
const app = root;

async function render(statusText = ''): Promise<void> {
  const state = await sendMessage<StateResponse>({ type: 'GET_STATE' });
  clearElement(app);

  app.append(el('h1', { text: 'Options' }));

  const enabled = Boolean(state.settings?.enabled);
  const checkbox = el('input', {
    attrs: { type: 'checkbox', id: 'enabled' },
  });
  checkbox.checked = enabled;
  checkbox.addEventListener('change', () => {
    void sendMessage({ type: 'SET_ENABLED', enabled: checkbox.checked }).then(() =>
      render('Settings saved to chrome.storage.local.'),
    );
  });

  const label = el('label', { attrs: { for: 'enabled' } });
  label.append(checkbox, document.createTextNode('Enable the page helper'));

  const clear = el('button', {
    text: 'Clear saved pages',
    attrs: { type: 'button' },
  });
  clear.addEventListener('click', () => {
    void sendMessage<{ ok: boolean }>({ type: 'CLEAR_READ_PAGES' }).then((result) =>
      render(result.ok ? 'Saved pages cleared.' : 'Could not clear saved pages.'),
    );
  });

  const actions = el('div', { className: 'row' });
  actions.append(clear);
  app.append(label, actions);
  if (statusText) {
    app.append(el('p', { className: 'muted', text: statusText }));
  }
}

void render();

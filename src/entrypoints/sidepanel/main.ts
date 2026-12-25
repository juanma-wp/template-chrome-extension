import '../../assets/ui.css';
import { clearElement, el, sendMessage } from '../../utils/dom';
import type { ReadPage } from '../../utils/storage';

type PagesResponse = {
  ok: boolean;
  pages?: ReadPage[];
};

const root = document.querySelector('#app');
if (!(root instanceof HTMLElement)) {
  throw new Error('Side panel root element is missing.');
}
const app = root;

async function render(): Promise<void> {
  const result = await sendMessage<PagesResponse>({ type: 'GET_READ_PAGES' });
  clearElement(app);

  app.append(el('h1', { text: 'Saved pages' }));

  if (!result.ok) {
    app.append(el('p', { text: 'Could not load saved pages.' }));
    return;
  }

  const pages = result.pages ?? [];
  if (pages.length === 0) {
    app.append(
      el('p', {
        className: 'muted',
        text: 'No pages saved yet. Open a matching page and mark it as read.',
      }),
    );
    return;
  }

  const list = el('ul');
  for (const page of pages) {
    const item = el('li');
    item.append(
      el('div', { text: page.title || page.url }),
      el('div', { className: 'muted', text: page.url }),
    );
    list.append(item);
  }
  app.append(list);
}

void render();

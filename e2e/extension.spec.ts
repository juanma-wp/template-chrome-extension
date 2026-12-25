import { expect, test } from './fixtures';

test('popup reads and writes local storage', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText(/Enabled/)).toBeVisible();

  await page.getByRole('button', { name: 'Disable' }).click();
  await expect(page.getByText(/Disabled/)).toBeVisible();
});

test('options page can clear saved pages', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/options.html`);

  await expect(page.getByRole('heading', { name: 'Options' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear saved pages' }).click();
  await expect(page.getByText('Saved pages cleared.')).toBeVisible();
});

test('side panel lists saved pages', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/sidepanel.html`);

  await expect(page.getByRole('heading', { name: 'Saved pages' })).toBeVisible();
  await expect(
    page.getByText('No pages saved yet. Open a matching page and mark it as read.'),
  ).toBeVisible();
});

test('content script marks a matching page as read', async ({
  context,
  extensionId,
}) => {
  const page = await context.newPage();
  await page.route('https://example.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!doctype html><html><head><title>Sample docs</title></head><body><h1>Docs</h1></body></html>',
    });
  });

  await page.goto('https://example.com/guide');
  const panel = page.locator('#chrome-extension-template-panel');
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: 'Mark as read' }).click();
  await expect(panel.getByText('Saved to local extension storage.')).toBeVisible();

  const sidePanel = await context.newPage();
  await sidePanel.goto(`chrome-extension://${extensionId}/sidepanel.html`);
  await expect(sidePanel.getByText('Sample docs')).toBeVisible();
  await expect(sidePanel.getByText('https://example.com/guide')).toBeVisible();
});

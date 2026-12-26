---
title: Getting started
description: 'Install {{EXTENSION_NAME}} from a local build or from the Chrome Web Store.'
---

# Getting started

## Install from a local build

1. Clone `https://github.com/{{GITHUB_OWNER}}/{{GITHUB_REPO}}`.
2. Run `npm install` and `npm run build`.
3. Open `chrome://extensions`, enable Developer mode, and choose **Load unpacked**.
4. Select the `.output/chrome-mv3` directory.

## Install from the store

When a production listing exists, install {{EXTENSION_NAME}} from the Chrome
Web Store. The listing summary, screenshots, and privacy policy must match the
files under `store/chrome-web-store/` and the [privacy policy](./privacy.md).

## First use

1. Open the popup and confirm the helper is enabled.
2. Visit a page that matches the content-script pattern.
3. Use **Mark as read** on the in-page panel.
4. Open the side panel to review saved pages.
5. Use Options to disable the helper or clear saved pages.

The sample match pattern is `https://example.com/*`. Forks must replace that
pattern with the sites the extension actually needs.

Next: [Features](./features/index.md) · [Permissions and privacy](./permissions-privacy.md)

---
title: Page helper
summary: Show a small panel on matching pages so the user can mark the current page as read.
order: 1
sidebar:
  order: 1
---

# Page helper

The content script runs only on `https://example.com/*`. When the helper is
enabled, it injects a panel with a **Mark as read** button. The service worker
accepts the message only from a trusted content-script sender on that origin,
then stores the URL, title, and timestamp in `chrome.storage.local`.

Disable the helper from the [popup](./popup.md) or the [options](./options.md)
page to stop the panel from appearing. See [Features](./index.md).

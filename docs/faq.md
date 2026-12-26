---
title: FAQ
description: 'Common questions about {{EXTENSION_NAME}}.'
---

# FAQ

## Where is my data stored?

Settings and saved pages stay in `chrome.storage.local` on the device. The
sample does not create an account or send that data to a server.

## Why does the helper only appear on some pages?

The content script runs only on its declared match pattern. The sample uses
`https://example.com/*`.

## How do I turn the helper off?

Use the popup toggle or the checkbox on the Options page.

## How do I delete saved pages?

Open Options and choose **Clear saved pages**.

## Where is the privacy policy?

The Chrome Web Store listing points at the [privacy policy](./privacy.md).
The same file is the public policy on the docs site.

## How do maintainers update the store listing?

Chrome Web Store API v2 uploads the package. Listing text, screenshots, and
privacy fields are copied from `store/chrome-web-store/` into the Developer
Dashboard. See that directory's README for the checklist.

---
title: Permissions and privacy
description: 'Manifest permissions, host access, and data use for {{EXTENSION_NAME}}.'
---

# Permissions and privacy

This page records the sample permission justifications. Keep it aligned with
the manifest, [the privacy policy](./privacy.md), and
`store/chrome-web-store/privacy-practices.md`.

## Declared access

- `sidePanel`
- `storage`
- content script match `https://example.com/*`

## Privacy policy

The public policy is [docs/privacy.md](./privacy.md). The store listing uses
the published `/privacy/` page on the docs site.

## Single purpose

Help the user mark matching documentation pages as read and review that local
list. The sample does not provide unrelated features.

## Permission justifications

### storage

The `storage` permission keeps the enabled flag and the list of pages the user
marked as read in `chrome.storage.local` on the device.

### sidePanel

The `sidePanel` permission is required because the sample includes a side panel
that lists saved pages. WXT adds this permission when the side panel
entrypoint exists.

## Host access

The sample declares no `host_permissions`. The content script runs only on the
match pattern `https://example.com/*` (`match:https://example.com/*`). It does
not request `<all_urls>` or `tabs`.

## Data use

- The extension stores settings and saved page metadata locally.
- It does not collect personally identifiable information for a remote server.
- It does not sell or share user data.
- It does not use data for advertising, credit, or unrelated purposes.
- Limited Use: data is used only to provide the page-helper feature.

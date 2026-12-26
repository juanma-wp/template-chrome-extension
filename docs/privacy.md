---
title: Privacy policy
description: 'Privacy policy for {{EXTENSION_NAME}}.'
---

# Privacy Policy

**{{EXTENSION_NAME}}** stores settings and saved page metadata in
`chrome.storage.local` on the user's device.

This policy is published for the Chrome Web Store at
`https://{{GITHUB_OWNER}}.github.io/{{GITHUB_REPO}}/privacy/`.

## Data collected

- Extension settings, such as whether the page helper is enabled
- URLs and titles of pages the user explicitly marks as read

## Data not collected

- No account, login, or remote profile
- No analytics or advertising identifiers
- No browsing history beyond pages the user chooses to save
- No sale or sharing of personal data

## Permissions

The sample extension requests `storage` so it can keep local settings, and
`sidePanel` because the sample includes a side panel.

The sample declares no `host_permissions`. The content script runs only on
`https://example.com/*` (`match:https://example.com/*`). There is no `tabs` or
`<all_urls>` access.

Replace this section if your fork adds hosts, network requests, or extra
permissions. Every manifest permission and content-script match must stay
justified here and in [Permissions and privacy](./permissions-privacy.md).

## Contact

Questions: open an issue at
`https://github.com/{{GITHUB_OWNER}}/{{GITHUB_REPO}}/issues`.

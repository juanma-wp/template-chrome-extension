# Privacy practices

Use this file when filling out the Chrome Web Store **Privacy practices** tab.
Keep it aligned with `docs/privacy.md` and `docs/permissions-privacy.md`.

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

Certify the matching checkboxes on the Privacy practices tab. The privacy
policy URL must point at the docs-site policy page.

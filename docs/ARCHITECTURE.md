# Architecture

Living map of **{{EXTENSION_NAME}}**. Update this file when entrypoints,
permissions, message types, or storage shape change.

The sample is a local-only page helper: a content script on
`https://example.com/*`, extension pages for the human UI, and a service
worker that validates messages and writes `chrome.storage.local`.

## How to read this repository

1. `docs/ARCHITECTURE.md` (this file)
2. `wxt.config.ts` and `src/entrypoints/`
3. `src/utils/messages.ts` then `src/entrypoints/background.ts`
4. `src/utils/storage.ts`
5. `docs/decisions/`

## Entrypoints

| Surface        | Source                          | Role                                                |
| -------------- | ------------------------------- | --------------------------------------------------- |
| Service worker | `src/entrypoints/background.ts` | Validates senders and messages; owns storage writes |
| Content script | `src/entrypoints/content.ts`    | Injects a page helper on the sample match pattern   |
| Popup          | `src/entrypoints/popup/`        | Toggle the helper; open options or the side panel   |
| Side panel     | `src/entrypoints/sidepanel/`    | Lists pages the user marked as read                 |
| Options        | `src/entrypoints/options/`      | Enable or disable the helper; clear saved pages     |

WXT generates the Manifest V3 file from these entrypoints plus `wxt.config.ts`.
Do not hand-edit `.output/` or `.wxt/`.

```mermaid
flowchart LR
  Page["Matching page"] --> CS["Content script"]
  Popup["Popup"] --> SW["Service worker"]
  Options["Options"] --> SW
  SidePanel["Side panel"] --> SW
  CS --> SW
  SW --> Storage["chrome.storage.local"]
```

## Permissions

| Permission  | Why it exists                                         |
| ----------- | ----------------------------------------------------- |
| `storage`   | Settings and saved pages stay on the device           |
| `sidePanel` | Added by WXT because the sample includes a side panel |

The sample declares no `host_permissions`. The content script runs only on its
match pattern. There is no `tabs`, `<all_urls>`, `web_accessible_resources`, or
`externally_connectable`.

CSP for extension pages: `script-src 'self'; object-src 'self'`.

## Messages

Every `chrome.runtime` message is parsed by `parseMessage` in
`src/utils/messages.ts`. The service worker then checks the sender.

| Type               | Content script | Extension page | Notes                                 |
| ------------------ | -------------- | -------------- | ------------------------------------- |
| `GET_STATE`        | yes            | yes            | Returns settings and saved-page count |
| `MARK_PAGE_READ`   | yes            | yes            | URL must be `https://example.com/...` |
| `SET_ENABLED`      | no             | yes            | Popup and options only                |
| `GET_READ_PAGES`   | no             | yes            | Side panel list                       |
| `CLEAR_READ_PAGES` | no             | yes            | Options page only in the sample UI    |

Sender rules:

- `sender.id` must equal `chrome.runtime.id`
- Extension pages: URL starts with `chrome-extension://<id>/`
- Content scripts: tab sender on an allowed `https://example.com` URL
- `MARK_PAGE_READ` from a content script must use the sender page URL
- URLs with credentials or length over 2048 are rejected

```mermaid
sequenceDiagram
  participant CS as Content script
  participant SW as Service worker
  participant Store as chrome.storage.local
  CS->>SW: GET_STATE
  SW->>Store: read settings
  SW-->>CS: enabled flag
  CS->>SW: MARK_PAGE_READ
  SW->>SW: validate sender and URL
  SW->>Store: write readPages
  SW-->>CS: ok
```

## Storage

All sample state lives in `chrome.storage.local`.

| Key         | Shape                                   |
| ----------- | --------------------------------------- |
| `settings`  | `{ enabled: boolean }`                  |
| `readPages` | `{ url, title, readAt }[]` newest first |

`markPageRead` serializes writes so two quick marks do not drop an entry.
Titles are stripped of control characters and capped at 200 characters.
At most 200 pages are kept.

## Sensitive areas

Change these only with tests and a matching update to this file:

- `wxt.config.ts` permissions, CSP, and host matches
- `src/entrypoints/` files and content-script match patterns
- `src/utils/messages.ts` parser, sender checks, and allowlists
- `src/entrypoints/background.ts` message router
- `src/utils/storage.ts` stored shape

## Decisions

See `docs/decisions/`. Add an ADR when a change alters the bundler, permission
model, message router, or another long-lived technical choice. ADR 0002 records
the pull request explainer trigger policy.

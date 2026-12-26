---
title: ADR 0001 Template foundations
---

# ADR 0001: Template foundations

- Status: accepted
- Date: 2026-12-25

## Context

This repository is a Manifest V3 starter for Chrome and Brave extensions that
are mostly written by AI coding agents. The owner needs a stack that stays
readable, least-privilege by default, and hard to misuse through message
passing.

## Decision

1. **Bundler: WXT on Vite.** WXT supplies file-based entrypoints, manifest
   generation, TypeScript defaults, unpacked builds, and zip packaging.
   Auto-imports stay disabled so every dependency is visible in source.
2. **Permission model: least privilege.** The sample requests `storage` only.
   WXT adds `sidePanel` because a side panel entrypoint exists. Content scripts
   use a narrow match pattern. The sample declares no `host_permissions`,
   `tabs`, or `<all_urls>`.
3. **Message router: parse, then authorize.** `src/utils/messages.ts` accepts
   only known types and fields. The service worker classifies the sender as an
   extension page or a content script and allows content scripts to send only
   `GET_STATE` and `MARK_PAGE_READ`.

## Consequences

- Agents add features by creating entrypoints and extending the message table,
  not by editing a generated manifest.
- A permission or message-type change must update `docs/ARCHITECTURE.md` and,
  when the choice is significant, a new ADR.
- Forks that need network access or broader hosts must justify the extra
  privilege in the pull request.

## Alternatives considered

- **Bare Vite + CRXJS.** Better when a project must keep a hand-written
  `manifest.json`. Rejected here because the template would have to reimplement
  packaging, entrypoint discovery, and MV3 build wiring.
- **Broad host permissions and a single trusted sender check.** Simpler router,
  but a future content script that forwarded page messages could toggle or wipe
  local state. Rejected in favor of sender-scoped message types.

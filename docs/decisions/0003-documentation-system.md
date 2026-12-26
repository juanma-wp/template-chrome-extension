---
title: ADR 0003 Documentation system
---

# ADR 0003: Documentation system

- Status: accepted
- Date: 2026-12-26

## Context

This template is mostly changed by AI coding agents. User-facing work can land
in the extension while the README, public docs, privacy notes, and Chrome Web
Store listing stay stale. Store review and users then see a product that no
longer matches the code.

A second failure mode is duplicated Markdown: GitHub, the docs site, and the
store listing each keep their own copy of the same page.

## Decision

1. **`docs/` is the single source of truth.** Getting started, features,
   permissions and privacy, the privacy policy, FAQ, changelog, architecture,
   and ADRs live in `docs/` as Markdown that GitHub can render as-is.
2. **Docs site: Astro Starlight in `docs-site/`.** Starlight is the default
   because it is a maintained Markdown documentation theme, builds a static
   site, and deploys cleanly to GitHub Pages. `docs-site/` contains only site
   config, theme wiring, and build glue. `npm run docs:prepare` copies `docs/`
   into an uncommitted Starlight content directory. No documentation pages are
   committed under `docs-site/`.
3. **GitHub-readable links.** Internal links use relative `.md` paths so they
   work on GitHub. The prepare step rewrites those links for the built site and
   drops the duplicate leading heading that Starlight already shows from
   frontmatter.
   Frontmatter is limited to fields Starlight needs and that GitHub shows as a
   table.
4. **Feature metadata.** Each file in `docs/features/` has `title`, `summary`,
   and `order`. `npm run docs:sync` copies that list into the README and the
   store detailed description.
5. **Store listing in git.** `store/chrome-web-store/` versions listing text,
   privacy practices, and images at Chrome Web Store sizes.
6. **Fail on drift.** `npm run check:docs` fails when the README or store
   feature lists drift from `docs/features/`, when a permission lacks a
   justification in `docs/privacy.md` or `docs/permissions-privacy.md`, or when
   listing text or images break store limits.
7. **`docs-site-layout` check.** CI fails if content files appear under
   `docs-site/` outside the allowed config and build files.
8. **`docs-impact` pull request check.** User-facing code changes must update
   `docs/features/` and `docs/changelog.md`, unless a human applies
   `skip-docs-impact`.
9. **Release validation.** Tag builds validate the changelog heading and the
   store listing files. API v2 upload stays gated on secrets. Listing text and
   images are updated in the Developer Dashboard from the files in git.

## Consequences

- Agents add a feature by writing code and a `docs/features/` page, then
  running `docs:sync`.
- The docs site cannot drift from GitHub Markdown because it reads `docs/`.
- Forks must enable GitHub Pages before the store privacy policy URL works.
- Placeholder screenshots ship with the template and must be replaced with
  real UI captures before a production listing.

## Alternatives considered

- **Hand-maintained README, docs site, and listing.** Rejected because agents
  skip one of the three copies.
- **Keep Starlight pages under `docs-site/src/content/docs/`.** Rejected
  because that duplicates `docs/` and GitHub would not be the reading surface.
- **VitePress or a hand-rolled docs site.** Viable, but Starlight already
  supplies navigation, search, and a GitHub Pages path with less template
  code.
- **Updating the Chrome Web Store listing through API v2.** Rejected because
  API v2 has no listing-metadata endpoints. Dashboard cookies do not belong in
  CI.

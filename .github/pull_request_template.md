## What and why

<!-- What changed, why it changed, and what a reader should understand first. Link the spec or issue. -->

## Suggested reading order

<!-- List the files a reviewer should open, in order. Start with docs/ARCHITECTURE.md if structure changed. -->

1.
2.
3.

## Diagram

<!-- If a user-facing or message flow changed, paste a short Mermaid diagram. Otherwise write "No flow change." -->

No flow change.

## Risks and careful review

<!-- Permissions, message types, storage, CSP, workflows, or anything easy to miss. -->

## User-facing documentation

<!-- If this pull request changes UI, entrypoints, permissions, or messages, list the docs you updated. Otherwise write "No user-facing change." -->

- [ ] `docs/features/` updated for each changed feature
- [ ] `npm run docs:sync` refreshed the README and store description from `docs/features/`
- [ ] `docs/changelog.md` has an Unreleased note
- [ ] Docs site content lives only in `docs/`; `docs-site/` has no Markdown pages
- [ ] Store listing text, permission justifications, and privacy docs still match the manifest
- [ ] Screenshots in `store/chrome-web-store/images/screenshots/` updated if the UI changed
- [ ] No user-facing change

## How to test manually

<!-- Steps a human can follow in the unpacked extension. -->

1.
2.

## Checklist

- [ ] Spec or issue is linked
- [ ] `npm run check` passes locally
- [ ] `npm run build` succeeds
- [ ] Permissions and host matches are still least-privilege
- [ ] Message handlers validate sender and payload
- [ ] No `innerHTML` / `eval` / remote code
- [ ] Tests cover the changed behavior
- [ ] `docs/ARCHITECTURE.md` updated if structure, entrypoints, permissions, or message types changed
- [ ] ADR added for a significant technical decision
- [ ] README or AGENTS.md updated if workflow or commands changed
- [ ] Feature docs, changelog, and store listing updated if the change is user-facing

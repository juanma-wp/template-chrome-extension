---
title: ADR 0002 PR explainer trigger policy
---

# ADR 0002: PR explainer trigger policy

- Status: accepted
- Date: 2026-12-25

## Context

The template can post an English walkthrough of each pull request so a human
owner can review agent-written code. Sending every fork diff to an LLM is
expensive and unsafe: a fork author can open many pull requests, and the diff
itself can contain prompt-injection text.

## Decision

1. Pull requests from branches in the same repository are explained
   automatically on `opened`, `synchronize`, and `reopened`.
2. Pull requests from forks are explained only when a maintainer adds the
   `explain-pr` label. That path uses `pull_request_target`, checks out the
   base commit only, reads the diff through the GitHub API, and never executes
   or installs code from the pull request head.
3. The labeled event must use the exact label `explain-pr`, and the actor must
   have `write`, `maintain`, or `admin` permission.
4. Dependabot pull requests are skipped.
5. If `PR_EXPLAINER_API_KEY` is absent, the job exits 0 and posts nothing.
6. The prompt and the posted comment both state that the diff is untrusted
   input.

## Consequences

- Same-repo agent work still gets an automatic walkthrough.
- Fork authors cannot spend the owner's API budget or trigger a privileged
  workflow by opening a pull request.
- A maintainer must opt in before a fork diff is sent to the model.
- The workflow keeps `contents: read` and `pull-requests: write` only.

## Alternatives considered

- **Explain every fork pull request automatically.** Rejected because of API
  cost abuse and prompt injection from untrusted diffs.
- **Never explain fork pull requests.** Rejected because a maintainer may still
  want a walkthrough after deciding the diff is worth reviewing.

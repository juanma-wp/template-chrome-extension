# {{EXTENSION_NAME}}

Manifest V3 starter for Chrome and Brave extensions that are mostly written by
AI coding agents. It ships a working TypeScript sample, a security baseline,
and CI that other GitHub organizations can reuse without hardcoded owners,
authors, extension IDs, or store URLs.

<!-- INIT:START -->

## Use this template from any GitHub account

1. On GitHub, click **Use this template** and create a new repository in your
   user account or organization. Any owner works; nothing in this repo is tied
   to a specific org.
2. Clone the new repository and install dependencies:

   ```bash
   git clone https://github.com/<owner>/<repo>.git
   cd <repo>
   npm install
   ```

3. Run the init script. It asks for the extension name, description,
   `owner/repo`, and author, rewrites placeholders, then deletes itself:

   ```bash
   npm run init
   ```

   Non-interactive form:

   ```bash
   npm run init -- --name "Docs Helper" --description "Track docs pages locally" --owner-repo "acme/docs-helper" --author "Alex Example"
   npm run init -- --help
   ```

4. Replace the sample match pattern `https://example.com/*` in
   `src/utils/constants.ts` and `src/entrypoints/content.ts` with the sites
   your extension actually needs.
5. Run `npm run check` and `npm run build`.
6. Optional: protect `main` with the required checks:

   ```bash
   bin/protect-branch <owner>/<repo>
   ```

   Mark the GitHub repository as a template if you want others to spawn copies
   from it.

Placeholders used before init: `{{EXTENSION_NAME}}`, `{{EXTENSION_DESCRIPTION}}`,
`{{GITHUB_OWNER}}`, `{{GITHUB_REPO}}`, `{{AUTHOR_NAME}}`, `{{CODEOWNER}}`.
For an organization, pass `--codeowner org/team`.

<!-- INIT:END -->

## Why WXT

`package.json` overrides `domutils` to 4.1.2 because WXT currently pulls a
vulnerable transitive copy through `linkedom`. Remove the override when upstream
ships a fixed graph.

The sample uses [WXT](https://wxt.dev/), a Vite-based framework for Manifest V3
extensions. WXT was chosen over a bare Vite + CRXJS setup because it already
solves the jobs a template would otherwise reimplement: file-based entrypoints,
manifest generation, TypeScript defaults, unpacked builds, zip packaging, and a
documented Playwright path. Vite is still the bundler; WXT is the extension
layer on top of it. Auto-imports are disabled so agents and reviewers can see
every dependency.

CRXJS remains a good fit when a project must keep a hand-written
`manifest.json` and a custom Vite pipeline. This template prefers conventions
that stay stable across agent-authored pull requests.

## Sample extension

The sample is a local-only page helper:

- Service worker validates messages and writes `chrome.storage.local`
- Content script runs on `https://example.com/*` and can mark a page as read
- Popup toggles the helper and opens options or the side panel
- Side panel lists saved pages
- Options page stores the enabled flag and can clear saved pages

Load the unpacked build from `.output/chrome-mv3` at `chrome://extensions`.

## Scripts

```bash
npm run dev        # WXT development mode
npm run check      # typecheck + lint + unit tests
npm run build      # production MV3 build
npm run test:e2e   # Playwright, loads the unpacked extension
npm run zip        # Chrome zip in .output/
```

`npm run check` is the local gate. CI also builds, runs e2e, and scans for
security issues.

## What each check does

| Check               | What it proves                                                                                                                                                                |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check / check`     | TypeScript strict compile, ESLint (including security rules), Prettier, Vitest                                                                                                |
| `build / build`     | WXT produces a loadable MV3 bundle and versions match `package.json`                                                                                                          |
| `e2e / e2e`         | Playwright loads the unpacked extension and exercises popup, options, side panel, and the content script                                                                      |
| `audit`             | `npm audit --audit-level=high` fails on high or critical dependency advisories                                                                                                |
| `gitleaks`          | The git history and tree do not contain committed secrets                                                                                                                     |
| `codeql`            | CodeQL scans JavaScript/TypeScript for common vulnerability patterns                                                                                                          |
| `init-smoke`        | Runs `npm run init` on a disposable copy and fails if placeholders remain                                                                                                     |
| `architecture-docs` | Fails when a PR changes entrypoints, permissions, or message types without updating `docs/ARCHITECTURE.md` or adding an ADR. Opt out with the `skip-architecture-docs` label. |
| `pr-explainer`      | Posts one English walkthrough comment when `PR_EXPLAINER_API_KEY` is set; skips green if the secret is absent                                                                 |

Reusable workflows live in `.github/workflows/reusable-*.yml` (`workflow_call`)
so another repository can call the same check, build, and e2e jobs:

```yaml
jobs:
  check:
    uses: owner/repo/.github/workflows/reusable-check.yml@<commit-sha>
```

## Code understanding

Start with [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the living map of
entrypoints, messages, storage, and permissions. Record long-lived choices in
[docs/decisions/](./docs/decisions/). Pull requests should follow the human
sections in the pull request template.

The architecture check **fails** rather than warns. Agents can ignore a warning,
and a structural change without an updated map is exactly the review gap this
template is meant to close. Apply `skip-architecture-docs` only when a human
agrees the map does not need to change.

### PR explainer setup

1. Add a repository secret `PR_EXPLAINER_API_KEY`.
2. Optional: set Actions variables `PR_EXPLAINER_API_URL` (OpenAI-compatible
   chat completions URL) and `PR_EXPLAINER_MODEL`.
3. Create the `explain-pr` label if fork walkthroughs will be used.
4. The workflow posts or updates one comment marked `pr-explainer`.
5. If the secret is missing, the job exits 0 and posts nothing.

Trigger policy:

- Pull requests from branches in this repository are explained automatically on
  open, synchronize, and reopen.
- Pull requests from forks are explained only when a maintainer adds
  `explain-pr`. That job uses `pull_request_target`, checks out the base commit
  only, reads the diff through the GitHub API, and never executes or installs
  code from the fork head. The actor must have write, maintain, or admin
  permission.
- Dependabot pull requests are skipped.
- The prompt and the comment both say the diff is untrusted input.

This policy exists because automatic fork explanations would let anyone spend
the owner's API budget, and because a fork diff can contain prompt-injection
text.

## Agent workflow

1. Write a short spec: user-visible behavior, permissions, storage, and hosts.
2. Branch from `main`.
3. Implement the change. Follow [AGENTS.md](./AGENTS.md).
4. Run `npm run check` and `npm run build`.
5. Open a pull request with the checklist.
6. Wait for CI.
7. Address automated review.
8. Get one human approval.
9. Merge, then tag `vX.Y.Z` to cut a release.

## Store submission and privacy checklist

Before the first Chrome Web Store upload:

- [ ] Extension name, description, and icons are final
- [ ] `package.json` version matches the git tag and built manifest
- [ ] Permissions and match patterns are the minimum the listing describes
- [ ] Privacy policy URL is public and matches actual data use ([PRIVACY.md](./PRIVACY.md) is a starting point)
- [ ] Listing discloses local storage and any host access
- [ ] No remote code, analytics, or undeclared data collection
- [ ] Screenshots and a short demo of popup, side panel, and content script
- [ ] Support contact and [SECURITY.md](./SECURITY.md) reporting path
- [ ] Manual first listing exists in the Chrome Developer Dashboard
- [ ] Optional GitHub secrets for later automated upload with Chrome Web Store API v2:
      `CHROME_EXTENSION_ID`, `CHROME_PUBLISHER_ID`,
      `CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL`, `CHROME_SERVICE_ACCOUNT_PRIVATE_KEY`
- [ ] GitHub Environment `chrome-web-store` with required reviewers

The release workflow zips the extension on `v*` tags. New publishers must use
API v2; create the first listing in the Developer Dashboard. Store upload runs
only when the v2 secrets are present and uses staged publish. Otherwise the job
skips upload and still attaches the zip to the GitHub release.

## Branch protection

```bash
bin/protect-branch <owner>/<repo>
```

Requires `gh` auth with admin rights. It enables required checks, pull
requests, one approval, no force pushes, and enforcement for admins.

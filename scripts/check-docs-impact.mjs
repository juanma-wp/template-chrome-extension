#!/usr/bin/env node
import { execFileSync } from 'node:child_process';

const SKIP_LABEL = 'skip-docs-impact';
const USER_FACING = [
  /^src\/entrypoints\//,
  /^src\/assets\//,
  /^wxt\.config\.ts$/,
  /^src\/utils\/messages\.ts$/,
  /^src\/utils\/constants\.ts$/,
  /^public\/icon-/,
];

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function changedFiles(base) {
  const output = git(['diff', '--name-only', `${base}...HEAD`]);
  return output ? output.split('\n') : [];
}

function hasSkipLabel() {
  const raw = process.env.PR_LABELS ?? '[]';
  try {
    const labels = JSON.parse(raw);
    return Array.isArray(labels) && labels.includes(SKIP_LABEL);
  } catch {
    return false;
  }
}

const base = process.env.BASE_SHA || process.env.GITHUB_BASE_REF;
if (!base) {
  console.error('BASE_SHA or GITHUB_BASE_REF is required.');
  process.exit(1);
}

const resolvedBase = process.env.BASE_SHA
  ? process.env.BASE_SHA
  : `origin/${process.env.GITHUB_BASE_REF}`;

if (hasSkipLabel()) {
  console.log(`Label ${SKIP_LABEL} is present; skipping docs impact check.`);
  process.exit(0);
}

const files = changedFiles(resolvedBase);
const userFacing = files.filter((file) =>
  USER_FACING.some((pattern) => pattern.test(file)),
);

if (userFacing.length === 0) {
  console.log('No user-facing extension files changed.');
  process.exit(0);
}

const touchedFeatures = files.some(
  (file) => file.startsWith('docs/features/') && file.endsWith('.md'),
);
const touchedChangelog = files.includes('docs/changelog.md');

if (touchedFeatures && touchedChangelog) {
  console.log('User-facing change includes feature docs and docs/changelog.md.');
  process.exit(0);
}

console.error(
  [
    'This pull request changes user-facing extension code without updating product documentation.',
    `User-facing files: ${userFacing.join(', ')}`,
    'Update docs/features/ and docs/changelog.md, then run npm run docs:sync so the README and store listing stay aligned.',
    'Refresh store screenshots when the UI changed.',
    `Apply the ${SKIP_LABEL} label only when a human agrees the change is intentionally undocumented.`,
  ].join('\n'),
);
process.exit(1);

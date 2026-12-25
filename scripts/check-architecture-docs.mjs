#!/usr/bin/env node
import { execFileSync } from 'node:child_process';

const SKIP_LABEL = 'skip-architecture-docs';
const STRUCTURAL = [
  /^wxt\.config\.ts$/,
  /^src\/entrypoints\//,
  /^src\/utils\/messages\.ts$/,
  /^src\/utils\/constants\.ts$/,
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
  console.log(`Label ${SKIP_LABEL} is present; skipping architecture doc check.`);
  process.exit(0);
}

const files = changedFiles(resolvedBase);
const structural = files.filter((file) =>
  STRUCTURAL.some((pattern) => pattern.test(file)),
);

if (structural.length === 0) {
  console.log('No structural extension files changed.');
  process.exit(0);
}

const touchedArchitecture = files.includes('docs/ARCHITECTURE.md');
const touchedAdr = files.some(
  (file) =>
    file.startsWith('docs/decisions/') &&
    file.endsWith('.md') &&
    file !== 'docs/decisions/0000-template.md',
);

if (touchedArchitecture || touchedAdr) {
  console.log('Structural change includes ARCHITECTURE.md or an ADR.');
  process.exit(0);
}

console.error(
  [
    'This pull request changes extension structure without updating the understanding docs.',
    `Structural files: ${structural.join(', ')}`,
    'Update docs/ARCHITECTURE.md or add an ADR under docs/decisions/,',
    `or apply the ${SKIP_LABEL} label if the change is intentionally undocumented.`,
  ].join('\n'),
);
process.exit(1);

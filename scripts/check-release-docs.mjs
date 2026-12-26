#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  changelogHasVersion,
  readBuiltManifest,
  validateStoreListing,
} from './docs-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const version = String(pkg.version ?? '');
const changelog = await readFile(path.join(root, 'docs/changelog.md'), 'utf8');
const errors = [];

if (!changelogHasVersion(changelog, version)) {
  errors.push(`docs/changelog.md is missing a ## [${version}] release heading.`);
}

const listing = await validateStoreListing(root, {
  manifest: await readBuiltManifest(root),
  preferBuiltManifest: true,
});
errors.push(...listing.errors);

if (errors.length > 0) {
  for (const error of errors) {
    console.error(error);
  }
  process.exit(1);
}

console.log(
  `Release docs OK for ${version}: changelog entry and store listing validated.`,
);

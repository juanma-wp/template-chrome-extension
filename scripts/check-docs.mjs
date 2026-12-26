#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  README_FEATURES_END,
  README_FEATURES_START,
  STORE_DIR,
  STORE_FEATURES_END,
  STORE_FEATURES_START,
  collectPermissionSurface,
  extractMarkedBlock,
  findMissingJustifications,
  loadFeatures,
  normalizeDocText,
  permissionNeedles,
  readBuiltManifest,
  renderReadmeFeatureList,
  renderStoreFeatureList,
  validateStoreListing,
} from './docs-lib.mjs';
import { checkDocsSiteLayout } from './check-docs-site-layout.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

function fail(message) {
  errors.push(message);
}

const features = await loadFeatures(root);
const readme = await readFile(path.join(root, 'README.md'), 'utf8');
const storeDescription = await readFile(
  path.join(root, STORE_DIR, 'description.md'),
  'utf8',
);
const featureIndex = await readFile(path.join(root, 'docs/features/index.md'), 'utf8');
const privacy = await readFile(path.join(root, 'docs/privacy.md'), 'utf8');
const permissionsPrivacy = await readFile(
  path.join(root, 'docs/permissions-privacy.md'),
  'utf8',
);

try {
  const readmeBlock = extractMarkedBlock(
    readme,
    README_FEATURES_START,
    README_FEATURES_END,
  );
  if (
    normalizeDocText(readmeBlock) !==
    normalizeDocText(renderReadmeFeatureList(features))
  ) {
    fail('README.md feature list is out of date. Run npm run docs:sync.');
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}

try {
  const storeBlock = extractMarkedBlock(
    storeDescription,
    STORE_FEATURES_START,
    STORE_FEATURES_END,
  );
  if (
    normalizeDocText(storeBlock) !== normalizeDocText(renderStoreFeatureList(features))
  ) {
    fail(
      'Store listing description feature list is out of date. Run npm run docs:sync.',
    );
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}

for (const feature of features) {
  if (!featureIndex.includes(`./${feature.slug}.md`)) {
    fail(`docs/features/index.md is missing a relative link to ${feature.slug}.md.`);
  }
  if (!featureIndex.includes(feature.summary)) {
    fail(`docs/features/index.md is missing the summary for ${feature.title}.`);
  }
}

const surface = await collectPermissionSurface(root, await readBuiltManifest(root));
const needles = permissionNeedles(surface);
const missingPrivacy = findMissingJustifications(needles, [privacy]);
const missingPermissionsPage = findMissingJustifications(needles, [permissionsPrivacy]);
if (missingPrivacy.length > 0) {
  fail(
    `docs/privacy.md is missing permission justifications for: ${missingPrivacy.join(', ')}.`,
  );
}
if (missingPermissionsPage.length > 0) {
  fail(
    `docs/permissions-privacy.md is missing permission justifications for: ${missingPermissionsPage.join(', ')}.`,
  );
}

const listing = await validateStoreListing(root, {
  manifest: await readBuiltManifest(root),
  preferBuiltManifest: true,
});
errors.push(...listing.errors);
errors.push(...(await checkDocsSiteLayout(root)));

if (errors.length > 0) {
  for (const error of errors) {
    console.error(error);
  }
  process.exit(1);
}

console.log(
  'Documentation sources, README, store listing, and privacy justifications are in sync.',
);

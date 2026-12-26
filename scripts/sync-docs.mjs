#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import {
  README_FEATURES_END,
  README_FEATURES_START,
  STORE_DIR,
  STORE_FEATURES_END,
  STORE_FEATURES_START,
  loadFeatures,
  renderReadmeFeatureList,
  renderStoreFeatureList,
  replaceMarkedBlock,
} from './docs-lib.mjs';

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function planSync(root) {
  const features = await loadFeatures(root);
  const files = new Map();

  const readme = await readFile(path.join(root, 'README.md'), 'utf8');
  files.set(
    'README.md',
    replaceMarkedBlock(
      readme,
      README_FEATURES_START,
      README_FEATURES_END,
      renderReadmeFeatureList(features),
    ),
  );

  const storeDescription = await readFile(
    path.join(root, STORE_DIR, 'description.md'),
    'utf8',
  );
  files.set(
    `${STORE_DIR}/description.md`,
    replaceMarkedBlock(
      storeDescription,
      STORE_FEATURES_START,
      STORE_FEATURES_END,
      renderStoreFeatureList(features),
    ),
  );

  return { features, files };
}

export async function syncDocs(root = defaultRoot) {
  const { files } = await planSync(root);
  for (const [relative, content] of files) {
    const target = path.join(root, relative);
    const options = (await prettier.resolveConfig(target)) ?? {};
    const formatted = await prettier.format(
      content.endsWith('\n') ? content : `${content}\n`,
      {
        ...options,
        filepath: target,
      },
    );
    await writeFile(target, formatted);
  }
}

const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isDirectRun) {
  await syncDocs();
  console.log('Synced README and store listing feature lists from docs/features.');
}

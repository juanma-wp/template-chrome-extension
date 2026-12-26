#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ALLOWED_FILES = new Set([
  'astro.config.mjs',
  'package.json',
  'tsconfig.json',
  'src/content.config.ts',
  'src/env.d.ts',
]);

const IGNORED_DIRS = new Set(['dist', 'node_modules', '.astro']);

async function walk(dir, root, files = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath, root, files);
    } else if (entry.isFile()) {
      files.push(path.relative(root, fullPath).replaceAll('\\', '/'));
    }
  }
  return files;
}

function trackedDocsSiteFiles(root) {
  try {
    const output = execFileSync(
      'git',
      ['ls-files', '--cached', '--others', '--exclude-standard', 'docs-site'],
      {
        cwd: root,
        encoding: 'utf8',
      },
    ).trim();
    return output
      ? output.split('\n').map((file) => file.replace(/^docs-site\//, ''))
      : [];
  } catch {
    return null;
  }
}

export async function checkDocsSiteLayout(root) {
  const docsSite = path.join(root, 'docs-site');
  const errors = [];
  try {
    await stat(docsSite);
  } catch {
    return ['docs-site/ is missing.'];
  }

  const tracked = trackedDocsSiteFiles(root);
  const files =
    tracked && tracked.length > 0 ? tracked : await walk(docsSite, docsSite);
  for (const file of files) {
    if (!ALLOWED_FILES.has(file)) {
      errors.push(
        `docs-site/${file} is not allowed. Keep documentation content in docs/ and limit docs-site/ to config, theme, and build glue.`,
      );
    }
  }

  for (const required of ALLOWED_FILES) {
    if (!files.includes(required)) {
      errors.push(`docs-site/${required} is missing.`);
    }
  }

  return errors;
}

const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isDirectRun) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const errors = await checkDocsSiteLayout(root);
  if (errors.length > 0) {
    for (const error of errors) {
      console.error(error);
    }
    process.exit(1);
  }
  console.log('docs-site/ contains only allowed config and build files.');
}

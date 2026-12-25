import { readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const SKIP_DIRS = new Set([
  '.git',
  'node_modules',
  '.output',
  '.wxt',
  'coverage',
  'playwright-report',
  'test-results',
  'dist',
]);

const TEXT_EXTENSIONS = new Set([
  '.md',
  '.json',
  '.ts',
  '.js',
  '.mjs',
  '.cjs',
  '.html',
  '.css',
  '.yml',
  '.yaml',
  '.txt',
]);

export function parseOwnerRepo(value) {
  const match = /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/.exec(value.trim());
  if (!match) {
    throw new Error('Expected owner/repo, for example acme/docs-helper.');
  }
  return { owner: match[1], repo: match[2] };
}

export function derivePackageName(name) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) {
    throw new Error('Could not derive a package name from the extension name.');
  }
  return slug;
}

export function buildReplacements(input) {
  return {
    '{{EXTENSION_NAME}}': input.name,
    '{{EXTENSION_DESCRIPTION}}': input.description,
    '{{PACKAGE_NAME}}': input.packageName,
    '{{GITHUB_OWNER}}': input.owner,
    '{{GITHUB_REPO}}': input.repo,
    '{{AUTHOR_NAME}}': input.author,
  };
}

function replaceTokensOnly(content, replacements) {
  let next = content;
  for (const [token, value] of Object.entries(replacements)) {
    next = next.split(token).join(value);
  }
  return next;
}

function replaceAllTokens(content, replacements) {
  return replaceTokensOnly(content, replacements)
    .replace(/<!-- INIT:START -->[\s\S]*?<!-- INIT:END -->\n?/g, '')
    .replace(/\n{3,}/g, '\n\n');
}

async function walk(dir, files = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath, files);
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

export async function applyInit(root, input) {
  const replacements = buildReplacements(input);
  const files = await walk(root);

  for (const file of files) {
    const ext = path.extname(file);
    const base = path.basename(file);
    if (!TEXT_EXTENSIONS.has(ext) && base !== 'CODEOWNERS' && base !== 'LICENSE') {
      continue;
    }
    const original = await readFile(file, 'utf8');
    const relative = path.relative(root, file);
    const updated = relative.startsWith(`tests${path.sep}`)
      ? replaceTokensOnly(original, replacements)
      : replaceAllTokens(original, replacements);
    if (updated !== original) {
      await writeFile(file, updated);
    }
  }

  const packagePath = path.join(root, 'package.json');
  const pkg = JSON.parse(await readFile(packagePath, 'utf8'));
  pkg.name = input.packageName;
  pkg.description = input.description;
  pkg.author = input.author;
  if (pkg.scripts) {
    delete pkg.scripts.init;
  }
  await writeFile(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);

  await rm(path.join(root, 'scripts/init.mjs'), { force: true });
  await rm(path.join(root, 'scripts/init-lib.mjs'), { force: true });
  await rm(path.join(root, 'scripts/init-lib.d.mts'), { force: true });
  await rm(path.join(root, 'tests/init.test.ts'), { force: true });

  const leftover = [];
  for (const file of await walk(root)) {
    const info = await stat(file);
    if (!info.isFile()) {
      continue;
    }
    const ext = path.extname(file);
    if (
      !TEXT_EXTENSIONS.has(ext) &&
      path.basename(file) !== 'CODEOWNERS' &&
      path.basename(file) !== 'LICENSE'
    ) {
      continue;
    }
    const content = await readFile(file, 'utf8');
    if (/\{\{[A-Z0-9_]+\}\}/.test(content)) {
      leftover.push(path.relative(root, file));
    }
  }

  if (leftover.length > 0) {
    throw new Error(`Placeholders remain in: ${leftover.join(', ')}`);
  }
}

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
  '.astro',
]);

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.woff',
  '.woff2',
  '.zip',
]);

const PLACEHOLDER_RE = /\{\{[A-Z0-9_]+\}\}/;

function isKebabCase(value) {
  return (
    value.length > 0 &&
    !value.startsWith('-') &&
    !value.endsWith('-') &&
    !value.includes('--') &&
    [...value].every((char) => /[a-z0-9-]/.test(char))
  );
}

function isCodeowner(value) {
  const parts = value.split('/');
  return (
    (parts.length === 1 || parts.length === 2) &&
    parts.every(
      (part) =>
        part.length > 0 && [...part].every((char) => /[A-Za-z0-9_.-]/.test(char)),
    )
  );
}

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

function assertSafeText(label, value, maxLength) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${label} is required.`);
  }
  if (value !== value.trim()) {
    throw new Error(`${label} must not start or end with whitespace.`);
  }
  if (value.length > maxLength) {
    throw new Error(`${label} must be at most ${maxLength} characters.`);
  }
  if (value.startsWith('--')) {
    throw new Error(`${label} must not look like a CLI flag.`);
  }
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code < 32 || code === 127) {
      throw new Error(`${label} must not contain control characters.`);
    }
  }
  if (/[<>]/.test(value)) {
    throw new Error(`${label} must not contain < or >.`);
  }
}

export function validateInitInput(input) {
  assertSafeText('Extension name', input.name, 45);
  assertSafeText('Description', input.description, 132);
  assertSafeText('Author', input.author, 80);
  parseOwnerRepo(`${input.owner}/${input.repo}`);
  if (!isKebabCase(input.packageName)) {
    throw new Error('Package name must be kebab-case.');
  }
  if (input.codeowner && !isCodeowner(input.codeowner)) {
    throw new Error('CODEOWNER must be a user or org/team.');
  }
}

export function buildReplacements(input) {
  return {
    '{{EXTENSION_NAME}}': input.name,
    '{{EXTENSION_DESCRIPTION}}': input.description,
    '{{PACKAGE_NAME}}': input.packageName,
    '{{GITHUB_OWNER}}': input.owner,
    '{{GITHUB_REPO}}': input.repo,
    '{{AUTHOR_NAME}}': input.author,
    '{{CODEOWNER}}': input.codeowner || input.owner,
  };
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function escapeJsonString(value) {
  return JSON.stringify(value).slice(1, -1);
}

function escapeSingleQuoted(value) {
  return value.replaceAll('\\', '\\\\').replaceAll("'", "\\'");
}

function escapeForFile(file, value) {
  const ext = path.extname(file);
  if (ext === '.json') {
    return escapeJsonString(value);
  }
  if (ext === '.html') {
    return escapeHtml(value);
  }
  if (['.ts', '.js', '.mjs', '.cjs'].includes(ext)) {
    return escapeSingleQuoted(value);
  }
  return value;
}

function replaceTokensOnly(content, replacements, file) {
  let next = content;
  for (const [token, value] of Object.entries(replacements)) {
    next = next.split(token).join(escapeForFile(file, value));
  }
  return next;
}

function replaceAllTokens(content, replacements, file) {
  return replaceTokensOnly(content, replacements, file)
    .replace(/<!-- INIT:START -->[\s\S]*?<!-- INIT:END -->\n?/g, '')
    .replace(/\n{3,}/g, '\n\n');
}

function isBinaryPath(file) {
  return BINARY_EXTENSIONS.has(path.extname(file).toLowerCase());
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

async function readTextIfPossible(file) {
  if (isBinaryPath(file)) {
    return null;
  }
  const buffer = await readFile(file);
  if (buffer.includes(0)) {
    return null;
  }
  return buffer.toString('utf8');
}

export async function applyInit(root, input) {
  validateInitInput(input);
  const replacements = buildReplacements(input);
  const files = await walk(root);
  const pending = [];

  for (const file of files) {
    const original = await readTextIfPossible(file);
    if (original === null) {
      continue;
    }
    const relative = path.relative(root, file);
    const updated = relative.startsWith(`tests${path.sep}`)
      ? replaceTokensOnly(original, replacements, file)
      : replaceAllTokens(original, replacements, file);
    if (updated !== original) {
      pending.push({ file, updated });
    }
  }

  const packagePath = path.join(root, 'package.json');
  const pendingPackage = pending.find((entry) => entry.file === packagePath);
  const packageSource = pendingPackage
    ? pendingPackage.updated
    : await readFile(packagePath, 'utf8');
  const pkg = JSON.parse(packageSource);
  pkg.name = input.packageName;
  pkg.description = input.description;
  pkg.author = input.author;
  if (pkg.scripts) {
    delete pkg.scripts.init;
  }
  const packageJson = `${JSON.stringify(pkg, null, 2)}\n`;
  if (pendingPackage) {
    pendingPackage.updated = packageJson;
  } else {
    pending.push({ file: packagePath, updated: packageJson });
  }

  const lockPath = path.join(root, 'package-lock.json');
  try {
    const lock = JSON.parse(await readFile(lockPath, 'utf8'));
    lock.name = input.packageName;
    if (lock.packages?.['']) {
      lock.packages[''].name = input.packageName;
    }
    pending.push({
      file: lockPath,
      updated: `${JSON.stringify(lock, null, 2)}\n`,
    });
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code !== 'ENOENT'
    ) {
      throw error;
    }
  }

  for (const entry of pending) {
    if (entry.file.endsWith('.json')) {
      JSON.parse(entry.updated);
    }
  }

  for (const entry of pending) {
    await writeFile(entry.file, entry.updated);
  }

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
    const content = await readTextIfPossible(file);
    if (content !== null && PLACEHOLDER_RE.test(content)) {
      leftover.push(path.relative(root, file));
    }
  }

  if (leftover.length > 0) {
    throw new Error(`Placeholders remain in: ${leftover.join(', ')}`);
  }
}

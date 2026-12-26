#!/usr/bin/env node
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_FILES = new Set(['decisions/0000-template.md']);

function toSiteSlug(relativeMd) {
  let slug = relativeMd.replace(/\\/g, '/').replace(/\.md$/, '').toLowerCase();
  if (slug === 'index') {
    return '';
  }
  if (slug.endsWith('/index')) {
    slug = slug.slice(0, -'/index'.length);
  }
  return slug;
}

function normalizeBase(raw) {
  if (!raw || raw === '/') {
    return '';
  }
  return raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

async function siteBase(root) {
  if (process.env.DOCS_BASE) {
    return normalizeBase(process.env.DOCS_BASE);
  }
  const config = await readFile(path.join(root, 'docs-site/astro.config.mjs'), 'utf8');
  const match = /DOCS_BASE \|\| '([^']+)'/.exec(config);
  return normalizeBase(match?.[1] ?? '/');
}

function stripLeadingH1(content) {
  return content.replace(/^(---\r?\n[\s\S]*?\r?\n---\r?\n+)# .*\r?\n+/, '$1');
}

function rewriteMarkdownLinks(content, fromRelative, docsRoot, base) {
  return content.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (full, text, href) => {
    if (
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('mailto:') ||
      href.startsWith('#')
    ) {
      return full;
    }
    const [rawPath, hash] = href.split('#');
    if (!rawPath.endsWith('.md')) {
      return full;
    }
    const absoluteTarget = path.resolve(docsRoot, path.dirname(fromRelative), rawPath);
    const relativeTarget = path
      .relative(docsRoot, absoluteTarget)
      .replaceAll('\\', '/');
    if (relativeTarget.startsWith('..')) {
      return full;
    }
    const toSlug = toSiteSlug(relativeTarget);
    const target = toSlug ? `${base}/${toSlug}/` : `${base}/`;
    const rewritten = hash ? `${target}#${hash}` : target;
    return `[${text}](${rewritten})`;
  });
}

async function walkMarkdown(dir, base, files = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relative = path.relative(base, fullPath).replaceAll('\\', '/');
    if (entry.isDirectory()) {
      await walkMarkdown(fullPath, base, files);
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.md') &&
      !SKIP_FILES.has(relative)
    ) {
      files.push(relative);
    }
  }
  return files;
}

export async function prepareDocsSite(root = defaultRoot) {
  const docsRoot = path.join(root, 'docs');
  const outRoot = path.join(root, 'docs-site/src/content/docs');
  const base = await siteBase(root);
  await rm(outRoot, { recursive: true, force: true });
  await mkdir(outRoot, { recursive: true });

  for (const relative of await walkMarkdown(docsRoot, docsRoot)) {
    const source = await readFile(path.join(docsRoot, relative), 'utf8');
    const rewritten = rewriteMarkdownLinks(
      stripLeadingH1(source),
      relative,
      docsRoot,
      base,
    );
    const target = path.join(outRoot, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, rewritten);
  }
}

const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isDirectRun) {
  await prepareDocsSite();
  console.log('Copied docs/ into the uncommitted Starlight content directory.');
}

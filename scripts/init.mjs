#!/usr/bin/env node
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyInit, derivePackageName, parseOwnerRepo } from './init-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readFlag(args, name) {
  const index = args.indexOf(name);
  if (index === -1) {
    return undefined;
  }
  return args[index + 1];
}

async function promptMissing(values) {
  if (!input.isTTY) {
    return values;
  }

  const rl = createInterface({ input, output });
  try {
    if (!values.name) {
      values.name = (await rl.question('Extension name: ')).trim();
    }
    if (!values.description) {
      values.description = (await rl.question('Description: ')).trim();
    }
    if (!values.ownerRepo) {
      values.ownerRepo = (await rl.question('GitHub owner/repo: ')).trim();
    }
    if (!values.author) {
      values.author = (await rl.question('Author: ')).trim();
    }
  } finally {
    rl.close();
  }
  return values;
}

function requireValue(label, value) {
  if (!value) {
    throw new Error(`Missing ${label}. Pass flags or run interactively.`);
  }
  return value;
}

const args = process.argv.slice(2);
const values = await promptMissing({
  name: readFlag(args, '--name'),
  description: readFlag(args, '--description'),
  ownerRepo: readFlag(args, '--owner-repo'),
  author: readFlag(args, '--author'),
  packageName: readFlag(args, '--package-name'),
});

const name = requireValue('name', values.name);
const description = requireValue('description', values.description);
const author = requireValue('author', values.author);
const { owner, repo } = parseOwnerRepo(requireValue('owner/repo', values.ownerRepo));
const packageName = values.packageName?.trim() || derivePackageName(name);

await applyInit(root, {
  name,
  description,
  owner,
  repo,
  author,
  packageName,
});

console.log(`Initialized ${name} (${owner}/${repo}).`);
console.log('Next: npm install && npm run check && npm run build');

#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  applyInit,
  derivePackageName,
  parseOwnerRepo,
  validateInitInput,
} from './init-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const HELP = `Usage: npm run init -- [options]

Initialize this template. Asks for any missing values when run in a TTY.

Options:
  --name <name>                 Extension name
  --description <text>          Short description
  --owner-repo <owner/repo>     GitHub owner and repository
  --author <name>               Author name
  --package-name <name>         Optional kebab-case npm package name
  --codeowner <user|org/team>   Optional CODEOWNERS entry (defaults to owner)
  --help                        Show this help
`;

function printHelp() {
  output.write(HELP);
}

function assertCleanTree() {
  try {
    const status = execFileSync('git', ['status', '--porcelain'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    if (status.trim()) {
      throw new Error('Working tree is dirty. Commit or stash changes before init.');
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('Working tree is dirty')) {
      throw error;
    }
  }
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
    if (!values.codeowner) {
      const answer = (
        await rl.question('CODEOWNERS user or org/team (blank = owner): ')
      ).trim();
      if (answer) {
        values.codeowner = answer;
      }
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

let parsed;
try {
  parsed = parseArgs({
    args: process.argv.slice(2),
    strict: true,
    options: {
      name: { type: 'string' },
      description: { type: 'string' },
      'owner-repo': { type: 'string' },
      author: { type: 'string' },
      'package-name': { type: 'string' },
      codeowner: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  throw new Error(`${message}\n\n${HELP}`, { cause: error });
}

if (parsed.values.help) {
  printHelp();
  process.exit(0);
}

assertCleanTree();

const values = await promptMissing({
  name: parsed.values.name,
  description: parsed.values.description,
  ownerRepo: parsed.values['owner-repo'],
  author: parsed.values.author,
  packageName: parsed.values['package-name'],
  codeowner: parsed.values.codeowner,
});

const name = requireValue('name', values.name);
const description = requireValue('description', values.description);
const author = requireValue('author', values.author);
const { owner, repo } = parseOwnerRepo(requireValue('owner/repo', values.ownerRepo));
const packageName = values.packageName?.trim() || derivePackageName(name);
const initInput = {
  name,
  description,
  owner,
  repo,
  author,
  packageName,
  codeowner: values.codeowner,
};

validateInitInput(initInput);
await applyInit(root, initInput);

console.log(`Initialized ${name} (${owner}/${repo}).`);
console.log('Next: npm run check && npm run build');

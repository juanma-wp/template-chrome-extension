import { mkdtemp, readFile, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyInit,
  derivePackageName,
  parseOwnerRepo,
  validateInitInput,
} from '../scripts/init-lib.mjs';

describe('init helpers', () => {
  it('parses owner/repo and rejects unsafe values', () => {
    expect(parseOwnerRepo('acme/docs-helper')).toEqual({
      owner: 'acme',
      repo: 'docs-helper',
    });
    expect(() => parseOwnerRepo('not a repo')).toThrow(/owner\/repo/);
    expect(() => parseOwnerRepo('acme/docs helper')).toThrow(/owner\/repo/);
  });

  it('derives a kebab-case package name', () => {
    expect(derivePackageName('Docs Read Tracker')).toBe('docs-read-tracker');
  });

  it('rejects unsafe init values', () => {
    expect(() =>
      validateInitInput({
        name: '</title><script>alert(1)</script>',
        description: 'Tracks docs pages locally.',
        owner: 'acme',
        repo: 'sample-docs-helper',
        author: 'Alex Example',
        packageName: 'sample-docs-helper',
      }),
    ).toThrow(/must not contain/);
    expect(() =>
      validateInitInput({
        name: '--description',
        description: 'Tracks docs pages locally.',
        owner: 'acme',
        repo: 'sample-docs-helper',
        author: 'Alex Example',
        packageName: 'sample-docs-helper',
      }),
    ).toThrow(/CLI flag/);
  });

  it('rewrites placeholders and removes the init script', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'ext-init-'));
    await mkdir(path.join(root, 'scripts'));
    await writeFile(
      path.join(root, 'package.json'),
      JSON.stringify(
        {
          name: 'chrome-extension-template',
          description: '{{EXTENSION_DESCRIPTION}}',
          scripts: { init: 'node scripts/init.mjs', check: 'echo ok' },
        },
        null,
        2,
      ),
    );
    await writeFile(
      path.join(root, 'README.md'),
      '<!-- INIT:START -->\nTemplate instructions\n<!-- INIT:END -->\n# {{EXTENSION_NAME}}\n',
    );
    await writeFile(path.join(root, 'scripts/init.mjs'), 'console.log("init")\n');
    await writeFile(path.join(root, 'scripts/init-lib.mjs'), 'export {}\n');
    await writeFile(
      path.join(root, 'popup.html'),
      '<title>{{EXTENSION_NAME}}</title>\n',
    );
    await writeFile(
      path.join(root, 'package.json'),
      JSON.stringify(
        {
          name: 'chrome-extension-template',
          description: '{{EXTENSION_DESCRIPTION}}',
          scripts: { init: 'node scripts/init.mjs', check: 'echo ok' },
        },
        null,
        2,
      ),
    );

    await applyInit(root, {
      name: 'Sample Docs Helper',
      description: 'Tracks "docs" locally.',
      owner: 'acme',
      repo: 'sample-docs-helper',
      author: 'Alex Example',
      packageName: 'sample-docs-helper',
    });

    const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8')) as {
      name: string;
      description: string;
      scripts: Record<string, string>;
    };
    const readme = await readFile(path.join(root, 'README.md'), 'utf8');

    expect(pkg.name).toBe('sample-docs-helper');
    expect(pkg.description).toBe('Tracks "docs" locally.');
    expect(await readFile(path.join(root, 'popup.html'), 'utf8')).toContain(
      '<title>Sample Docs Helper</title>',
    );
    expect(pkg.scripts.init).toBeUndefined();
    expect(readme).toContain('# Sample Docs Helper');
    expect(readme).not.toContain('Template instructions');
    expect(readme).not.toContain('{{EXTENSION_NAME}}');
  });
});

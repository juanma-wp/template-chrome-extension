import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkDocsSiteLayout } from '../scripts/check-docs-site-layout.mjs';

async function writeAllowedTree(root: string): Promise<void> {
  await mkdir(path.join(root, 'docs-site/src'), { recursive: true });
  await writeFile(
    path.join(root, 'docs-site/astro.config.mjs'),
    'export default {};\n',
  );
  await writeFile(path.join(root, 'docs-site/package.json'), '{}\n');
  await writeFile(path.join(root, 'docs-site/tsconfig.json'), '{}\n');
  await writeFile(path.join(root, 'docs-site/src/content.config.ts'), 'export {};\n');
  await writeFile(path.join(root, 'docs-site/src/env.d.ts'), 'export {};\n');
}

function gitInit(root: string): void {
  execFileSync('git', ['init'], { cwd: root });
  execFileSync('git', ['config', 'user.email', 'dev@example.com'], { cwd: root });
  execFileSync('git', ['config', 'user.name', 'Dev'], { cwd: root });
}

describe('docs-site layout check', () => {
  it('passes when docs-site contains only allowed config files', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'docs-site-layout-'));
    await writeAllowedTree(root);
    gitInit(root);
    execFileSync('git', ['add', 'docs-site'], { cwd: root });
    expect(await checkDocsSiteLayout(root)).toEqual([]);
  });

  it('fails when Markdown content is added under docs-site', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'docs-site-layout-'));
    await writeAllowedTree(root);
    await mkdir(path.join(root, 'docs-site/src/content/docs'), { recursive: true });
    await writeFile(
      path.join(root, 'docs-site/src/content/docs/index.md'),
      '# Duplicate\n',
    );
    gitInit(root);
    execFileSync('git', ['add', 'docs-site'], { cwd: root });
    const errors = await checkDocsSiteLayout(root);
    expect(errors.join('\n')).toMatch(/docs-site\/src\/content\/docs\/index\.md/);
  });
});

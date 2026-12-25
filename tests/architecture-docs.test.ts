import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

async function initRepo(): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), 'arch-docs-'));
  execFileSync('git', ['init'], { cwd: root });
  execFileSync('git', ['config', 'user.email', 'dev@example.com'], { cwd: root });
  execFileSync('git', ['config', 'user.name', 'Dev'], { cwd: root });
  await mkdir(path.join(root, 'src/utils'), { recursive: true });
  await mkdir(path.join(root, 'docs/decisions'), { recursive: true });
  await writeFile(path.join(root, 'src/utils/messages.ts'), 'export const n = 1;\n');
  await writeFile(path.join(root, 'docs/ARCHITECTURE.md'), '# Architecture\n');
  execFileSync('git', ['add', '.'], { cwd: root });
  execFileSync('git', ['commit', '-m', 'base'], { cwd: root });
  return root;
}

function runCheck(root: string, labels: string[] = []): number {
  try {
    execFileSync('node', [path.resolve('scripts/check-architecture-docs.mjs')], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        BASE_SHA: 'HEAD~1',
        PR_LABELS: JSON.stringify(labels),
      },
    });
    return 0;
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error) {
      return Number(error.status) || 1;
    }
    return 1;
  }
}

describe('architecture doc check', () => {
  it('fails when message types change without docs', async () => {
    const root = await initRepo();
    await writeFile(path.join(root, 'src/utils/messages.ts'), 'export const n = 2;\n');
    execFileSync('git', ['add', '.'], { cwd: root });
    execFileSync('git', ['commit', '-m', 'change messages'], { cwd: root });
    expect(runCheck(root)).toBe(1);
  });

  it('passes when ARCHITECTURE.md is updated', async () => {
    const root = await initRepo();
    await writeFile(path.join(root, 'src/utils/messages.ts'), 'export const n = 2;\n');
    await writeFile(
      path.join(root, 'docs/ARCHITECTURE.md'),
      '# Architecture\n\nUpdated.\n',
    );
    execFileSync('git', ['add', '.'], { cwd: root });
    execFileSync('git', ['commit', '-m', 'change messages and docs'], { cwd: root });
    expect(runCheck(root)).toBe(0);
  });

  it('passes with the opt-out label', async () => {
    const root = await initRepo();
    await writeFile(path.join(root, 'src/utils/messages.ts'), 'export const n = 2;\n');
    execFileSync('git', ['add', '.'], { cwd: root });
    execFileSync('git', ['commit', '-m', 'change messages'], { cwd: root });
    expect(runCheck(root, ['skip-architecture-docs'])).toBe(0);
  });
});

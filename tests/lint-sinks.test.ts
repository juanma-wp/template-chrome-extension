import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function lintSnippet(source: string): number {
  try {
    execFileSync('npx', ['eslint', '--stdin', '--stdin-filename', 'src/sink.ts'], {
      cwd: path.resolve('.'),
      encoding: 'utf8',
      input: source,
    });
    return 0;
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error) {
      return Number(error.status) || 1;
    }
    return 1;
  }
}

describe('unsafe DOM sinks', () => {
  it('rejects bracket-notation innerHTML assignment', () => {
    expect(
      lintSnippet('const user = "x";\ndocument.body["innerHTML"] = user;\n'),
    ).toBeGreaterThan(0);
  });

  it('rejects srcdoc assignment and inline handlers', () => {
    expect(
      lintSnippet(
        'const user = "x";\nconst iframe = document.createElement("iframe");\niframe.srcdoc = user;\n',
      ),
    ).toBeGreaterThan(0);
    expect(
      lintSnippet(
        'const user = "x";\nconst node = document.createElement("button");\nnode.setAttribute("onclick", user);\n',
      ),
    ).toBeGreaterThan(0);
  });
});

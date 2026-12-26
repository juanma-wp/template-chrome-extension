import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  changelogHasVersion,
  collectPermissionSurface,
  loadFeatures,
  parseFrontmatter,
  readImageSize,
  renderReadmeFeatureList,
  validateStoreListing,
} from '../scripts/docs-lib.mjs';

function pngWithSize(width: number, height: number): Buffer {
  const buffer = Buffer.alloc(24);
  buffer[0] = 0x89;
  buffer[1] = 0x50;
  buffer[2] = 0x4e;
  buffer[3] = 0x47;
  buffer.writeUInt32BE(width, 16);
  buffer.writeUInt32BE(height, 20);
  return buffer;
}

describe('documentation helpers', () => {
  it('parses feature frontmatter', () => {
    const parsed = parseFrontmatter(
      '---\ntitle: Popup\nsummary: Toggle the helper.\norder: 2\n---\n\nBody.\n',
    );
    expect(parsed.data.title).toBe('Popup');
    expect(parsed.data.order).toBe(2);
    expect(parsed.body.trim()).toBe('Body.');
  });

  it('loads sample features from the repository', async () => {
    const features = await loadFeatures(process.cwd());
    expect(features.map((feature) => feature.slug)).toEqual([
      'page-helper',
      'popup',
      'side-panel',
      'options',
    ]);
    expect(renderReadmeFeatureList(features)).toContain('**Page helper.**');
  });

  it('collects sample permissions and the content-script match', async () => {
    const surface = await collectPermissionSurface(process.cwd());
    expect(surface.permissions).toEqual(['sidePanel', 'storage']);
    expect(surface.contentScriptMatches).toContain('https://example.com/*');
  });

  it('reads PNG dimensions', () => {
    expect(readImageSize(pngWithSize(1280, 800))).toEqual({
      width: 1280,
      height: 800,
      type: 'png',
    });
  });

  it('detects changelog release headings', () => {
    expect(changelogHasVersion('## [0.1.0] - 2026-12-25\n', '0.1.0')).toBe(true);
    expect(changelogHasVersion('## [Unreleased]\n', '0.1.0')).toBe(false);
  });

  it('fails store validation when a permission justification is missing', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'store-docs-'));
    await mkdir(path.join(root, 'store/chrome-web-store/images/screenshots'), {
      recursive: true,
    });
    await mkdir(path.join(root, 'src/entrypoints/sidepanel'), { recursive: true });
    await mkdir(path.join(root, 'src/utils'), { recursive: true });
    await mkdir(path.join(root, 'docs'), { recursive: true });
    await writeFile(
      path.join(root, 'package.json'),
      JSON.stringify({ description: 'Track docs pages locally' }),
    );
    await writeFile(
      path.join(root, 'wxt.config.ts'),
      "export default { manifest: { permissions: ['storage'] } };\n",
    );
    await writeFile(
      path.join(root, 'src/utils/constants.ts'),
      "export const SAMPLE_MATCH_PATTERN = 'https://example.com/*';\n",
    );
    await writeFile(
      path.join(root, 'store/chrome-web-store/listing.json'),
      JSON.stringify({
        name: 'Docs Helper',
        shortDescription: 'Track docs pages locally',
        category: 'Productivity',
        language: 'en',
        homepageUrl: 'https://example.github.io/docs-helper/',
        privacyPolicyUrl: 'https://example.github.io/docs-helper/privacy/',
      }),
    );
    await writeFile(
      path.join(root, 'store/chrome-web-store/description.md'),
      'A local page helper.\n',
    );
    await writeFile(
      path.join(root, 'store/chrome-web-store/privacy-practices.md'),
      '# Privacy practices\n\n## Single purpose\n\nHelp readers.\n\n## Permission justifications\n\n### storage\n\nLocal settings.\n',
    );
    await writeFile(
      path.join(root, 'docs/privacy.md'),
      '# Privacy Policy\n\nUses storage.\n',
    );
    await writeFile(
      path.join(root, 'store/chrome-web-store/images/icon-128.png'),
      pngWithSize(128, 128),
    );
    await writeFile(
      path.join(root, 'store/chrome-web-store/images/screenshots/01.png'),
      pngWithSize(1280, 800),
    );

    const result = await validateStoreListing(root);
    expect(result.errors.join('\n')).toMatch(/sidePanel/);
  });
});

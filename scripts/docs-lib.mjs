import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

export const FEATURES_DIR = 'docs/features';
export const README_FEATURES_START = '<!-- FEATURES:START -->';
export const README_FEATURES_END = '<!-- FEATURES:END -->';
export const STORE_FEATURES_START = '<!-- FEATURES:START -->';
export const STORE_FEATURES_END = '<!-- FEATURES:END -->';
export const STORE_DIR = 'store/chrome-web-store';
export const SHORT_DESCRIPTION_MAX = 132;
export const DETAILED_DESCRIPTION_MAX = 16000;
export const STORE_NAME_MAX = 75;
export const SCREENSHOT_SIZES = [
  { width: 1280, height: 800 },
  { width: 640, height: 400 },
];
export const PROMO_SMALL = { width: 440, height: 280 };
export const PROMO_MARQUEE = { width: 1400, height: 560 };
export const STORE_ICON = { width: 128, height: 128 };

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

export function parseFrontmatter(content) {
  const match = FRONTMATTER_RE.exec(content);
  if (!match) {
    throw new Error('Expected YAML frontmatter delimited by ---.');
  }
  const data = {};
  for (const rawLine of match[1].split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const separator = line.indexOf(':');
    if (separator === -1) {
      throw new Error(`Invalid frontmatter line: ${rawLine}`);
    }
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (/^-?\d+$/.test(value)) {
      data[key] = Number(value);
    } else if (value === 'true' || value === 'false') {
      data[key] = value === 'true';
    } else {
      data[key] = value;
    }
  }
  return { data, body: match[2].replace(/^\n/, '') };
}

export function featureSlug(fileName) {
  return fileName.replace(/\.md$/, '');
}

export async function loadFeatures(root) {
  const dir = path.join(root, FEATURES_DIR);
  const entries = await readdir(dir);
  const features = [];
  for (const entry of entries) {
    if (!entry.endsWith('.md') || entry === 'README.md' || entry === 'index.md') {
      continue;
    }
    const file = path.join(dir, entry);
    const parsed = parseFrontmatter(await readFile(file, 'utf8'));
    const title = String(parsed.data.title ?? '').trim();
    const summary = String(parsed.data.summary ?? '').trim();
    const order = Number(parsed.data.order ?? 100);
    if (!title || !summary) {
      throw new Error(`${FEATURES_DIR}/${entry} needs title and summary frontmatter.`);
    }
    features.push({
      slug: featureSlug(entry),
      file: `${FEATURES_DIR}/${entry}`,
      title,
      summary,
      order: Number.isFinite(order) ? order : 100,
      body: parsed.body.trim(),
    });
  }
  features.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
  if (features.length === 0) {
    throw new Error(`No feature files found in ${FEATURES_DIR}.`);
  }
  return features;
}

export function renderReadmeFeatureList(features) {
  return features
    .map((feature) => `- **${feature.title}.** ${feature.summary}`)
    .join('\n');
}

export function renderStoreFeatureList(features) {
  return features.map((feature) => `- ${feature.title}: ${feature.summary}`).join('\n');
}

export function replaceMarkedBlock(content, start, end, inner) {
  const startIndex = content.indexOf(start);
  const endIndex = content.indexOf(end);
  if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
    throw new Error(`Missing ${start} / ${end} markers.`);
  }
  return `${content.slice(0, startIndex + start.length)}\n${inner}\n${content.slice(endIndex)}`;
}

export function extractMarkedBlock(content, start, end) {
  const startIndex = content.indexOf(start);
  const endIndex = content.indexOf(end);
  if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
    throw new Error(`Missing ${start} / ${end} markers.`);
  }
  return content.slice(startIndex + start.length, endIndex).trim();
}

export function normalizeDocText(content) {
  return content.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
}

export function renderDocsFeaturePage(feature) {
  return `---
title: ${feature.title}
description: ${feature.summary}
sidebar:
  order: ${feature.order}
---

${feature.summary}

${feature.body}
`;
}

export function renderDocsFeatureIndex(features) {
  const links = features
    .map((feature) => `- [${feature.title}](./${feature.slug}/): ${feature.summary}`)
    .join('\n');
  return `---
title: Features
description: User-facing features documented from docs/features.
sidebar:
  order: 0
---

These pages are generated from [\`docs/features/\`](https://github.com/{{GITHUB_OWNER}}/{{GITHUB_REPO}}/tree/main/docs/features).
Edit the source files, then run \`npm run docs:sync\`.

${links}
`;
}

const ARRAY_PATTERNS = {
  permissions: /permissions\s*:\s*\[([^\]]*)\]/,
  host_permissions: /host_permissions\s*:\s*\[([^\]]*)\]/,
  optional_permissions: /optional_permissions\s*:\s*\[([^\]]*)\]/,
  optional_host_permissions: /optional_host_permissions\s*:\s*\[([^\]]*)\]/,
};

function extractStringArray(source, key) {
  const pattern = ARRAY_PATTERNS[key];
  if (!pattern) {
    throw new Error(`Unsupported manifest array key: ${key}`);
  }
  const match = pattern.exec(source);
  if (!match) {
    return [];
  }
  return [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map((entry) => entry[1]);
}

async function pathExists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

async function collectContentScriptMatches(root) {
  const matches = new Set();
  const constantsPath = path.join(root, 'src/utils/constants.ts');
  if (await pathExists(constantsPath)) {
    const constants = await readFile(constantsPath, 'utf8');
    const sample = /SAMPLE_MATCH_PATTERN\s*=\s*['"]([^'"]+)['"]/.exec(constants);
    if (sample) {
      matches.add(sample[1]);
    }
  }

  const entryDir = path.join(root, 'src/entrypoints');
  if (!(await pathExists(entryDir))) {
    return [...matches];
  }
  const files = await readdir(entryDir);
  for (const file of files) {
    if (!file.endsWith('.ts')) {
      continue;
    }
    const source = await readFile(path.join(entryDir, file), 'utf8');
    for (const match of source.matchAll(/matches\s*:\s*\[([^\]]*)\]/g)) {
      for (const literal of match[1].matchAll(/['"]([^'"]+)['"]/g)) {
        matches.add(literal[1]);
      }
    }
  }
  return [...matches];
}

export async function collectPermissionSurface(root, manifest = null) {
  if (manifest) {
    const contentScriptMatches = (manifest.content_scripts ?? []).flatMap(
      (script) => script.matches ?? [],
    );
    return {
      permissions: [...(manifest.permissions ?? [])].sort(),
      hostPermissions: [
        ...(manifest.host_permissions ?? []),
        ...(manifest.optional_host_permissions ?? []),
      ].sort(),
      optionalPermissions: [...(manifest.optional_permissions ?? [])].sort(),
      contentScriptMatches: [...new Set(contentScriptMatches)].sort(),
    };
  }

  const config = await readFile(path.join(root, 'wxt.config.ts'), 'utf8');
  const permissions = new Set(extractStringArray(config, 'permissions'));
  const hostPermissions = new Set([
    ...extractStringArray(config, 'host_permissions'),
    ...extractStringArray(config, 'optional_host_permissions'),
  ]);
  const optionalPermissions = extractStringArray(config, 'optional_permissions');
  if (await pathExists(path.join(root, 'src/entrypoints/sidepanel'))) {
    permissions.add('sidePanel');
  }
  return {
    permissions: [...permissions].sort(),
    hostPermissions: [...hostPermissions].sort(),
    optionalPermissions: [...optionalPermissions].sort(),
    contentScriptMatches: (await collectContentScriptMatches(root)).sort(),
  };
}

export function permissionNeedles(surface) {
  return [
    ...surface.permissions,
    ...surface.optionalPermissions,
    ...surface.hostPermissions,
    ...surface.contentScriptMatches.map((match) => `match:${match}`),
  ];
}

export function findMissingJustifications(needles, documents) {
  const haystack = documents.join('\n');
  return needles.filter((needle) => {
    const token = needle.startsWith('match:') ? needle.slice('match:'.length) : needle;
    return !haystack.includes(token);
  });
}

export function readImageSize(buffer) {
  if (
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e
  ) {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
      type: 'png',
    };
  }
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset < buffer.length - 8) {
      if (buffer[offset] !== 0xff) {
        break;
      }
      const marker = buffer[offset + 1];
      const size = buffer.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xc3) {
        return {
          height: buffer.readUInt16BE(offset + 5),
          width: buffer.readUInt16BE(offset + 7),
          type: 'jpeg',
        };
      }
      offset += 2 + size;
    }
  }
  throw new Error('Unsupported image type; use PNG or JPEG.');
}

function sizeMatches(actual, expected) {
  return actual.width === expected.width && actual.height === expected.height;
}

export async function validateStoreListing(root, options = {}) {
  const errors = [];
  const storeRoot = path.join(root, STORE_DIR);
  const listing = JSON.parse(
    await readFile(path.join(storeRoot, 'listing.json'), 'utf8'),
  );
  const description = await readFile(path.join(storeRoot, 'description.md'), 'utf8');
  const practices = await readFile(
    path.join(storeRoot, 'privacy-practices.md'),
    'utf8',
  );
  const privacy = await readFile(path.join(root, 'docs/privacy.md'), 'utf8');
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

  const name = String(listing.name ?? '');
  const shortDescription = String(listing.shortDescription ?? '');
  if (!name) {
    errors.push('listing.json is missing name.');
  }
  if (name.length > STORE_NAME_MAX) {
    errors.push(
      `Store name is ${name.length} characters; the limit is ${STORE_NAME_MAX}.`,
    );
  }
  if (!shortDescription) {
    errors.push('listing.json is missing shortDescription.');
  }
  if (shortDescription.length > SHORT_DESCRIPTION_MAX) {
    errors.push(
      `Short description is ${shortDescription.length} characters; the Chrome Web Store limit is ${SHORT_DESCRIPTION_MAX}.`,
    );
  }
  if (shortDescription !== pkg.description) {
    errors.push('listing.json shortDescription must match package.json description.');
  }
  if (!listing.category) {
    errors.push('listing.json is missing category.');
  }
  if (!listing.language) {
    errors.push('listing.json is missing language.');
  }
  if (!String(listing.privacyPolicyUrl ?? '').startsWith('https://')) {
    errors.push('listing.json privacyPolicyUrl must be an https URL.');
  }
  if (!String(listing.homepageUrl ?? '').startsWith('https://')) {
    errors.push('listing.json homepageUrl must be an https URL.');
  }
  if (description.length > DETAILED_DESCRIPTION_MAX) {
    errors.push(
      `Detailed description is ${description.length} characters; the limit is ${DETAILED_DESCRIPTION_MAX}.`,
    );
  }
  if (
    !practices.includes('## Single purpose') ||
    !practices.includes('## Permission justifications')
  ) {
    errors.push(
      'privacy-practices.md must include Single purpose and Permission justifications sections.',
    );
  }

  const imagesDir = path.join(storeRoot, 'images');
  const iconPath = path.join(imagesDir, 'icon-128.png');
  try {
    const icon = readImageSize(await readFile(iconPath));
    if (!sizeMatches(icon, STORE_ICON)) {
      errors.push(`Store icon must be 128x128, found ${icon.width}x${icon.height}.`);
    }
  } catch (error) {
    errors.push(
      `Store icon: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  const screenshotDir = path.join(imagesDir, 'screenshots');
  let screenshots;
  try {
    screenshots = (await readdir(screenshotDir)).filter((file) =>
      /\.(png|jpe?g)$/i.test(file),
    );
  } catch {
    screenshots = [];
  }
  if (screenshots.length < 1 || screenshots.length > 5) {
    errors.push('Provide between 1 and 5 store screenshots.');
  }
  for (const file of screenshots) {
    try {
      const size = readImageSize(await readFile(path.join(screenshotDir, file)));
      const ok = SCREENSHOT_SIZES.some((expected) => sizeMatches(size, expected));
      if (!ok) {
        errors.push(
          `${file} is ${size.width}x${size.height}; screenshots must be 1280x800 or 640x400.`,
        );
      }
    } catch (error) {
      errors.push(`${file}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  for (const [file, expected, required] of [
    ['promo-small.png', PROMO_SMALL, false],
    ['promo-marquee.png', PROMO_MARQUEE, false],
  ]) {
    const imagePath = path.join(imagesDir, file);
    if (!(await pathExists(imagePath))) {
      if (required) {
        errors.push(`Missing ${file}.`);
      }
      continue;
    }
    try {
      const size = readImageSize(await readFile(imagePath));
      if (!sizeMatches(size, expected)) {
        errors.push(
          `${file} is ${size.width}x${size.height}; expected ${expected.width}x${expected.height}.`,
        );
      }
    } catch (error) {
      errors.push(`${file}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  let manifest = options.manifest ?? null;
  if (!manifest && options.preferBuiltManifest) {
    const manifestPath = path.join(root, '.output/chrome-mv3/manifest.json');
    if (await pathExists(manifestPath)) {
      manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    }
  }
  const surface = await collectPermissionSurface(root, manifest);
  const needles = permissionNeedles(surface);
  const missingStore = findMissingJustifications(needles, [practices, description]);
  const missingPrivacy = findMissingJustifications(needles, [privacy]);
  if (missingStore.length > 0) {
    errors.push(
      `Store listing or privacy practices are missing justifications for: ${missingStore.join(', ')}.`,
    );
  }
  if (missingPrivacy.length > 0) {
    errors.push(
      `docs/privacy.md is missing permission justifications for: ${missingPrivacy.join(', ')}.`,
    );
  }

  return { errors, listing, surface };
}

export async function readBuiltManifest(root) {
  const manifestPath = path.join(root, '.output/chrome-mv3/manifest.json');
  if (!(await pathExists(manifestPath))) {
    return null;
  }
  return JSON.parse(await readFile(manifestPath, 'utf8'));
}

export function changelogHasVersion(changelog, version) {
  const heading = `## [${version}]`;
  return changelog.split('\n').some((line) => line.startsWith(heading));
}

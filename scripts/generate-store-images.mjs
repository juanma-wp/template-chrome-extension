#!/usr/bin/env node
import { mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imagesDir = path.join(root, 'store/chrome-web-store/images');
const screenshotDir = path.join(imagesDir, 'screenshots');

const GREEN = '#1f4b3a';
const CREAM = '#f4fbf7';
const INK = '#12352a';

function svg(width, height, body) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  );
}

async function writePng(file, width, height, body) {
  await sharp(svg(width, height, body))
    .png()
    .toFile(file);
}

function screenshotBody(title, lines) {
  const items = lines
    .map(
      (line, index) =>
        `<text x="96" y="${280 + index * 48}" fill="${INK}" font-size="28" font-family="system-ui, sans-serif">${line}</text>`,
    )
    .join('');
  return `
    <rect width="1280" height="800" fill="${CREAM}"/>
    <rect x="0" y="0" width="1280" height="88" fill="${GREEN}"/>
    <text x="48" y="56" fill="#ffffff" font-size="32" font-family="system-ui, sans-serif">${title}</text>
    <rect x="64" y="140" width="1152" height="580" rx="16" fill="#ffffff" stroke="${GREEN}" stroke-width="4"/>
    ${items}
  `;
}

await mkdir(screenshotDir, { recursive: true });
await copyFile(
  path.join(root, 'public/icon-128.png'),
  path.join(imagesDir, 'icon-128.png'),
);

await writePng(
  path.join(imagesDir, 'promo-small.png'),
  440,
  280,
  `<rect width="440" height="280" fill="${GREEN}"/>
   <polygon points="220,48 332,140 220,232 108,140" fill="${CREAM}"/>
   <polygon points="220,88 292,140 220,192 148,140" fill="${GREEN}"/>`,
);

await writePng(
  path.join(imagesDir, 'promo-marquee.png'),
  1400,
  560,
  `<rect width="1400" height="560" fill="${GREEN}"/>
   <polygon points="700,80 980,280 700,480 420,280" fill="${CREAM}"/>
   <polygon points="700,160 880,280 700,400 520,280" fill="${GREEN}"/>`,
);

const shots = [
  [
    '01-popup.png',
    'Popup',
    ['Enabled · 0 saved page(s)', 'Disable    Options    Side panel'],
  ],
  [
    '02-page-helper.png',
    'Page helper',
    ['This page is not marked as read.', 'Mark as read'],
  ],
  [
    '03-side-panel.png',
    'Saved pages',
    ['No pages saved yet.', 'Open a matching page and mark it as read.'],
  ],
  ['04-options.png', 'Options', ['Enable the page helper', 'Clear saved pages']],
];

for (const [file, title, lines] of shots) {
  await writePng(
    path.join(screenshotDir, file),
    1280,
    800,
    screenshotBody(title, lines),
  );
}

console.log('Wrote store listing images.');

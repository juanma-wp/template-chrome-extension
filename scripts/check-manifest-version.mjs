import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const manifestPath = path.join(root, '.output/chrome-mv3/manifest.json');

let manifest;
try {
  manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
} catch {
  console.error(`Missing ${manifestPath}. Run npm run build before checking versions.`);
  process.exit(1);
}

const packageVersion = String(pkg.version ?? '');
const manifestVersion = String(manifest.version ?? '');
const cleaned = packageVersion.replace(/-.*$/, '');

if (manifestVersion !== cleaned && manifestVersion !== packageVersion) {
  console.error(
    `Version mismatch: package.json is ${packageVersion}, manifest is ${manifestVersion}.`,
  );
  process.exit(1);
}

console.log(`Version OK: package.json ${packageVersion}, manifest ${manifestVersion}.`);

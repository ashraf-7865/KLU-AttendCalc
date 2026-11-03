/**
 * scripts/copy-logo.js
 *
 * Copies the approved KLU AttendCalc logo PNG from the Antigravity
 * app-data upload cache into the project's public/images folder.
 * Run automatically as the `predev` npm script.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

const src = path.join(
  process.env.APPDATA || process.env.HOME,
  '.gemini',
  'antigravity-ide',
  'brain',
  '925b6b48-f5f9-4982-893e-ac7897785f9c',
  '.user_uploaded',
  'media_1791652478172.png'
);

const destDir = path.join(projectRoot, 'public', 'images');
const dest = path.join(destDir, 'klu-attendcalc-logo.png');

// Already done
if (fs.existsSync(dest)) {
  console.log('[copy-logo] Logo already present, skipping.');
  process.exit(0);
}

if (!fs.existsSync(src)) {
  console.warn('[copy-logo] Source logo not found at expected path:');
  console.warn('  ', src);
  console.warn('[copy-logo] Please manually copy the logo PNG to:');
  console.warn('  ', dest);
  process.exit(0); // non-fatal — dev server still starts
}

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
console.log('[copy-logo] Logo copied to:', dest);

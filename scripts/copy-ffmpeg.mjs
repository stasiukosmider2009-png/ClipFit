import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const srcDir = resolve(root, 'node_modules/@ffmpeg/core/dist/esm');
const destDir = resolve(root, 'public/ffmpeg/st');

mkdirSync(destDir, { recursive: true });

for (const file of ['ffmpeg-core.js', 'ffmpeg-core.wasm']) {
  const from = resolve(srcDir, file);
  const to = resolve(destDir, file);
  if (existsSync(from)) {
    copyFileSync(from, to);
  }
}

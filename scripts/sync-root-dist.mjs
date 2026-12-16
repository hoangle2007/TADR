import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'web', 'dist');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('[sync-root-dist] Missing web/dist/index.html. Run build first.');
  process.exit(1);
}

fs.copyFileSync(path.join(distDir, 'index.html'), path.join(rootDir, 'index.html'));

for (const folder of ['assets', 'images']) {
  const src = path.join(distDir, folder);
  const dst = path.join(rootDir, folder);
  if (fs.existsSync(src)) {
    fs.rmSync(dst, { recursive: true, force: true });
    fs.cpSync(src, dst, { recursive: true });
  }
}

console.log('[sync-root-dist] Synced web/dist -> workspace root (index.html, assets/, images/)');

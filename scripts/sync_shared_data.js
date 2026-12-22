import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'games', 'loan-bien', 'data');
const targets = [
  path.join(root, 'app', 'assets', 'data'),
];

const files = fs.readdirSync(srcDir).filter((f) => f.endsWith('.json'));
for (const dst of targets) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of files) {
    fs.copyFileSync(path.join(srcDir, f), path.join(dst, f));
  }
  console.log(`Synced ${files.length} JSON files -> ${path.relative(root, dst)}`);
}

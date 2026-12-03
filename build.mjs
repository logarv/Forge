import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const WEB = path.join(ROOT, 'web');
const DIST = path.join(ROOT, 'dist');
const ANDROID_WWW = path.join(ROOT, 'android', 'app', 'src', 'main', 'assets', 'www');
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const item of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, item.name), to = path.join(dst, item.name);
    if (item.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}
if (!fs.existsSync(path.join(WEB, 'index.html'))) throw new Error('web/index.html is missing.');
fs.rmSync(DIST, { recursive: true, force: true });
copyDir(WEB, DIST);
if (fs.existsSync(path.join(ROOT, 'android'))) {
  fs.rmSync(ANDROID_WWW, { recursive: true, force: true });
  copyDir(WEB, ANDROID_WWW);
  console.log(`Android WebView bundle: ${ANDROID_WWW}`);
}
console.log(`FORGE ${packageJson.version} build complete.`);
console.log(`Vercel static output: ${DIST}`);

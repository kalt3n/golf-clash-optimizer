// Puts the current version's screens (../updates) and the screenshot reader into dist/, ready for electron-builder.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { gunzipSync } from 'node:zlib';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')), latest = JSON.parse(readFileSync('../updates/latest.json', 'utf8'));
const pack = readFileSync(join('../updates', latest.file));
if (latest.version !== version) throw new Error(`The update is ${latest.version} but the app is ${version}`);
if (createHash('sha256').update(pack).digest('hex') !== latest.sha256) throw new Error('The update file does not match its checksum');
rmSync('dist', { recursive: true, force: true });
const root = resolve('dist');
for (const [name, data] of Object.entries(JSON.parse(gunzipSync(pack).toString('utf8')).files)) {
  const file = resolve(root, name);
  if (!file.startsWith(root + sep)) throw new Error(`Unsafe path: ${name}`);
  mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, Buffer.from(data, 'base64'));
}
mkdirSync('dist/ocr', { recursive: true });
cpSync('node_modules/tesseract.js/dist/worker.min.js', 'dist/ocr/worker.min.js');
for (const f of readdirSync('node_modules/tesseract.js-core')) if (/^tesseract-core.*lstm.*\.(js|wasm)$/.test(f)) cpSync(`node_modules/tesseract.js-core/${f}`, `dist/ocr/${f}`);
cpSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'dist/ocr/eng.traineddata.gz');
console.log(`Version ${version} unpacked`);

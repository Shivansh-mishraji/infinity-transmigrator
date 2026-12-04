import { readdir, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../dist/', import.meta.url);
const dist = fileURLToPath(root);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const pngCRC = data => {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
};
const chunk = (type, bytes) => {
  const data = Buffer.concat([Buffer.from(type), bytes]);
  const length = Buffer.alloc(4); length.writeUInt32BE(bytes.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(pngCRC(data));
  return Buffer.concat([length, data, crc]);
};
// Original geometric icon, generated without fonts or external artwork.
function icon(size) {
  const header = Buffer.alloc(13); header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4);
  header[8] = 8; header[9] = 2;
  const pixels = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size - .5, v = (y + .5) / size - .5;
    const ring = Math.abs(Math.hypot(Math.abs(u) - .14, v) - .14) < .026;
    const diamond = Math.abs(Math.abs(u) / .33 + Math.abs(v) / .4 - 1) < .045;
    const color = ring ? [239,205,131] : diamond ? [158,198,162] : [23,37,31];
    pixels.set(color, y * (size * 3 + 1) + 1 + 3 * x);
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR',header), chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}
await mkdir(join(dist,'icons'), { recursive: true });
for (const size of [192,512]) await writeFile(join(dist,'icons',`infinity-${size}.png`), icon(size));
async function walk(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes:true })) {
    const path = join(dir,entry.name);
    if (entry.isDirectory()) result.push(...await walk(path));
    else if (!['sw.js','asset-manifest.json','start-offline.py','start-offline.cmd','OFFLINE-PLAY.txt'].includes(relative(dist,path))) result.push(path);
  }
  return result;
}
const assets = [];
for (const path of (await walk(dist)).sort()) {
  const bytes = await readFile(path);
  assets.push({path:'/'+relative(dist,path).split(sep).join('/'), sha256:hash(bytes)});
}
if (!assets.some(a=>a.path==='/index.html')) throw new Error('Missing production index');
const template = await readFile(new URL('./offline-worker.js',import.meta.url),'utf8');
const version = hash(JSON.stringify(assets)+template);
const manifest = {version, assets};
await writeFile(join(dist,'asset-manifest.json'), JSON.stringify(manifest,null,2)+'\n');
await writeFile(join(dist,'sw.js'), 'const RELEASE = '+JSON.stringify(manifest)+';\n'+template);
await copyFile(new URL('./start-offline.py',import.meta.url),join(dist,'start-offline.py'));
await copyFile(new URL('./start-offline.cmd',import.meta.url),join(dist,'start-offline.cmd'));
await writeFile(join(dist,'OFFLINE-PLAY.txt'),'Extract this complete directory. On Windows with Python 3 installed, double-click start-offline.cmd. Alternatively, run python start-offline.py (or python3 start-offline.py). Open http://127.0.0.1:8765/. No Internet or developer-side service is required. Keep the same browser profile and port for saves. Export journeys before moving devices or clearing data. Do not expose the loopback server to the public network.\n');
console.log('Offline release '+version+' contains '+assets.length+' verified asset entries.');

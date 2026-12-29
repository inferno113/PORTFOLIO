// Downloads what tools/room/render.py needs into tools/room/assets (about 120 MB, not part of the site).
// Poly Haven assets are CC0, Microsoft Rocketbox is MIT. Every file is checked against its published hash.
//   node tools/room/fetch.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'assets');
const HEADERS = { 'User-Agent': 'asset-fetch/1.0' };

const TEXTURES = ['wood_table_001', 'wooden_panels', 'herringbone_parquet'];
const MODELS = { GreenChair_01: '1k', side_table_tall_01: '1k', marble_bust_01: '1k' };
const PEOPLE = ['Male_Adult_02'];
const CLIPS = ['m_sit_chair_breathe_01'];

const md5 = (data) => crypto.createHash('md5').update(data).digest('hex');
/** The name git gives a file's contents. */
const gitHash = (data) => crypto.createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');

async function json(url) {
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
}

/** @returns {Promise<{ to: string, url: string, hash: string, check: (data: Buffer) => string }[]>} */
async function polyHaven() {
  const files = (id) => json(`https://api.polyhaven.com/files/${id}`);
  const list = [];
  const add = (to, { url, md5: hash }) => list.push({ to, url, hash, check: md5 });
  for (const id of TEXTURES) {
    const maps = await files(id);
    for (const [map, short] of [['Diffuse', 'diff'], ['nor_gl', 'nor'], ['Rough', 'rough']]) add(`textures/${id}_${short}.jpg`, maps[map]['2k'].jpg);
  }
  for (const [id, size] of Object.entries(MODELS)) {
    const { gltf } = (await files(id)).gltf[size];
    add(`models/${id}/${path.basename(new URL(gltf.url).pathname)}`, gltf);
    for (const [name, file] of Object.entries(gltf.include)) add(`models/${id}/${name}`, file);
  }
  return list;
}

async function rocketbox() {
  const repository = 'microsoft/Microsoft-Rocketbox';
  const { tree } = await json(`https://api.github.com/repos/${repository}/git/trees/master?recursive=1`);
  const list = [];
  for (const { type, path: from, sha } of tree) {
    if (type !== 'blob' || !from.startsWith('Assets/')) continue;
    const name = path.posix.basename(from);
    const who = PEOPLE.find((p) => from.includes(`/${p}/`) && (name.endsWith('.tga') || name === `${p}.fbx`));
    const to = who ? `people/${who}/${name}` : CLIPS.some((c) => name === `${c}.max.fbx`) ? `clips/${name}` : null;
    if (to) list.push({ to, url: `https://raw.githubusercontent.com/${repository}/master/${from.split('/').map(encodeURIComponent).join('/')}`, hash: sha, check: gitHash });
  }
  return list;
}

const queue = (await Promise.all([polyHaven(), rocketbox()])).flat();
let kept = 0;
let fetched = 0;

async function work() {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const file = path.resolve(ROOT, job.to);
    // Names come from remote catalogues: never let one climb out of the folder.
    if (!file.startsWith(ROOT + path.sep)) throw new Error(`Refusing to write ${job.to}`);
    if (fs.existsSync(file) && job.check(fs.readFileSync(file)) === job.hash) {
      kept++;
      continue;
    }
    const response = await fetch(job.url, { headers: HEADERS });
    if (!response.ok) throw new Error(`${job.url} answered ${response.status}`);
    const data = Buffer.from(await response.arrayBuffer());
    if (job.check(data) !== job.hash) throw new Error(`${job.to} does not match its published hash`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    fetched++;
  }
}

await Promise.all(Array.from({ length: 6 }, work));
console.log(`${fetched} files downloaded, ${kept} already there: ${ROOT}`);

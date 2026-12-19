// Vercel build: ចម្លងឯកសារទៅ public/ ហើយបង្កើតសំឡេង MP3 ខ្មែរ (Neural) សម្រាប់គ្រប់ពាក្យ
// រត់លើកុំព្យូទ័រក៏បាន៖  npm install && npm run build
// មិនធ្វើឱ្យ build បរាជ័យទេ បើបង្កើតសំឡេងមិនបាន — កម្មវិធីនៅតែប្រើ /api/tts បាន។
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { synthKhmer, closeTts, DEFAULT_VOICE, DEFAULT_RATE } from '../lib/tts.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public');
const STATIC = ['index.html', 'peg.html', 'adventure.html', 'sw.js', 'manifest.webmanifest', 'assets', 'icons', 'audio'];

// 1) copy static files
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const f of STATIC) {
  const src = path.join(root, f);
  if (fs.existsSync(src)) fs.cpSync(src, path.join(out, f), { recursive: true });
}

// 2) collect every phrase the games speak
const sandbox = { globalThis: {} };
sandbox.window = sandbox.globalThis;
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/khmer-data.js'), 'utf8'), sandbox);
const { KHMER_DATA, KHMER_PHRASES } = sandbox.globalThis;
const texts = new Set();
for (const i of KHMER_DATA) { texts.add(i.letter); texts.add(i.word); }
for (const v of Object.values(KHMER_PHRASES)) (Array.isArray(v) ? v : [v]).forEach(t => texts.add(t.trim()));

// 3) generate audio (committed recordings in audio/ win: manual entries in audio/manifest.json are kept)
const audioOut = path.join(out, 'audio');
fs.mkdirSync(audioOut, { recursive: true });
const committed = fs.existsSync(path.join(root, 'audio/manifest.json'))
  ? JSON.parse(fs.readFileSync(path.join(root, 'audio/manifest.json'), 'utf8')) : {};
const manifest = {};
let made = 0, kept = 0, failed = 0;
const engines = {};

for (const text of texts) {
  const own = committed[text];
  if (own && fs.existsSync(path.join(root, 'audio', own)) && !own.startsWith('tts-')) { manifest[text] = own; kept++; continue; }
  const file = 'tts-' + crypto.createHash('sha1').update(`${DEFAULT_VOICE}|${DEFAULT_RATE}|${text}`).digest('hex').slice(0, 12) + '.mp3';
  const cached = path.join(root, 'audio', file);
  if (fs.existsSync(cached)) { manifest[text] = file; kept++; continue; }
  try {
    const { audio, engine } = await synthKhmer(text);
    fs.writeFileSync(path.join(audioOut, file), audio);
    manifest[text] = file;
    engines[engine] = (engines[engine] || 0) + 1;
    made++;
    console.log(`✅ [${engine}] ${text}`);
  } catch (err) {
    failed++;
    console.log(`❌ ${text}: ${err.message}`);
  }
}
closeTts();

fs.writeFileSync(path.join(audioOut, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`\nសំឡេង (${DEFAULT_VOICE}, ${DEFAULT_RATE}): ថ្មី ${made} ${JSON.stringify(engines)} • មានរួច ${kept} • បរាជ័យ ${failed} • សរុប ${texts.size}`);
process.exit(0);

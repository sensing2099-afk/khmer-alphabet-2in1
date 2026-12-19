// បង្កើតឯកសារសំឡេង MP3 ខ្មែរទាំងអស់ទុកក្នុង audio/ (ដំណើរការលើកុំព្យូទ័រដែលមានអ៊ីនធឺណិត)
//   npm run audio
// បន្ទាប់មក deploy ម្ដងទៀត — កម្មវិធីនឹងប្រើឯកសារ MP3 ទាំងនេះមុនគេ (លឿន និងដំណើរការក្រៅបណ្ដាញ)។
// ចង់ប្រើសំឡេងគ្រូថតផ្ទាល់? ជំនួសឯកសារ .mp3 ណាមួយក្នុង audio/ ដោយរក្សាឈ្មោះដដែល (មើល audio/manifest.json)។

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = path.join(root, 'audio');
const manifestPath = path.join(audioDir, 'manifest.json');

// Load the shared dataset
const sandbox = { globalThis: {} };
sandbox.window = sandbox.globalThis;
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/khmer-data.js'), 'utf8'), sandbox);
const { KHMER_DATA, KHMER_PHRASES } = sandbox.globalThis;

const texts = new Set();
for (const item of KHMER_DATA) { texts.add(item.letter); texts.add(item.word); }
for (const v of Object.values(KHMER_PHRASES)) (Array.isArray(v) ? v : [v]).forEach(t => texts.add(t.trim()));

fs.mkdirSync(audioDir, { recursive: true });
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
const force = process.argv.includes('--force');

let ok = 0, skipped = 0, failed = 0;
for (const text of texts) {
  const file = crypto.createHash('sha1').update(text).digest('hex').slice(0, 12) + '.mp3';
  const out = path.join(audioDir, file);
  if (!force && fs.existsSync(out)) { manifest[text] = file; skipped++; continue; }

  const url = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=km&q=' + encodeURIComponent(text);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://translate.google.com/' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    manifest[text] = file;
    ok++;
    console.log('✅', text, '→', file);
  } catch (err) {
    failed++;
    console.log('❌', text, err.message);
  }
  await new Promise(r => setTimeout(r, 400)); // be gentle
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`\nរួចរាល់៖ ថ្មី ${ok} • មានរួច ${skipped} • បរាជ័យ ${failed} • សរុប ${texts.size}`);

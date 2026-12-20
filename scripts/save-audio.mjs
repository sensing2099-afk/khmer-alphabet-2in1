// npm run audio — បង្កើតសំឡេង ហើយរក្សាទុកក្នុង audio/ (commit ទៅ GitHub បាន)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.join(root, 'public/audio');
const to = path.join(root, 'audio');
const keep = new Set(JSON.parse(fs.readFileSync(path.join(root, 'public/audio-keep.json'), 'utf8')));
fs.mkdirSync(to, { recursive: true });
// teacher recordings stay in recordings/ (converted at every build), so rec-*.mp3 is not copied
for (const f of fs.readdirSync(from)) if (!f.startsWith('rec-')) fs.copyFileSync(path.join(from, f), path.join(to, f));
let removed = 0;
for (const f of fs.readdirSync(to)) if (f.startsWith('tts-') && !keep.has(f)) { fs.rmSync(path.join(to, f)); removed++; }
console.log(`បានរក្សាទុកសំឡេងក្នុង audio/ (លុបចាស់ ${removed})`);

// npm run audio — បង្កើតសំឡេង ហើយរក្សាទុកក្នុង audio/ (commit ទៅ GitHub បាន)
// លុបឯកសារ tts-*.mp3 ចាស់ៗដែលលែងប្រើ (សំឡេងថតផ្ទាល់ មិនប៉ះពាល់ទេ)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.join(root, 'public/audio');
const to = path.join(root, 'audio');
fs.mkdirSync(to, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(path.join(from, 'manifest.json'), 'utf8'));
const used = new Set(Object.values(manifest));
for (const f of fs.readdirSync(from)) fs.copyFileSync(path.join(from, f), path.join(to, f));
let removed = 0;
for (const f of fs.readdirSync(to)) {
  if (f.startsWith('tts-') && !used.has(f)) { fs.rmSync(path.join(to, f)); removed++; }
}
console.log(`បានរក្សាទុកសំឡេងក្នុង audio/ (លុបចាស់ ${removed})`);

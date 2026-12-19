// npm run audio — បង្កើតសំឡេងលើកុំព្យូទ័រ ហើយរក្សាទុកក្នុង audio/ (commit ទៅ GitHub បាន)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.join(root, 'public/audio');
const to = path.join(root, 'audio');
fs.mkdirSync(to, { recursive: true });
for (const f of fs.readdirSync(from)) fs.copyFileSync(path.join(from, f), path.join(to, f));
console.log('បានរក្សាទុកសំឡេងក្នុង audio/ — git add audio && git commit && git push');

// Prints every phrase the site speaks as JSON: { "km": [...], "en": [...] }
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sb = { globalThis: {} }; sb.window = sb.globalThis;
for (const f of ['assets/khmer-data.js', 'assets/book-data.js']) vm.runInNewContext(fs.readFileSync(path.join(root, f), 'utf8'), sb);
const { KHMER_DATA, KHMER_PHRASES, BOOK } = sb.globalThis;
const t = new Set();
KHMER_DATA.forEach(i => { t.add(i.letter); t.add(i.word); });
Object.values(KHMER_PHRASES).flat().forEach(x => t.add(x.trim()));
BOOK.bookSpeechTexts().forEach(x => x && t.add(x));
const all = [...t];
const isKm = s => /[\u1780-\u17FF]/.test(s);
process.stdout.write(JSON.stringify({ km: all.filter(isKm), en: all.filter(s => !isKm(s)) }, null, 1));

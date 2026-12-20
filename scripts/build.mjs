// Vercel / GitHub build: ចម្លងឯកសារទៅ public/ ហើយបង្កើតសំឡេង MP3 ខ្មែរសម្រាប់គ្រប់ពាក្យ
//  • មាន GEMINI_API_KEY → សំឡេង Gemini 3.8 Flash TTS (ប្ដូរទៅប្រើលុះត្រាតែបានគ្រប់ទាំងអស់)
//  • មិនទាន់គ្រប់ → ប្រើ Microsoft ស្រីមុំ សិន ហើយរក្សាឯកសារ Gemini ដែលបានរួចទុក (run ម្ដងទៀតដើម្បីបន្ត)
// មិនធ្វើឱ្យ build បរាជ័យទេ។
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  synthGemini, synthKiri, synthEdge, synthGoogle, closeTts, hasGemini, hasKiri, geminiProfile, kiriProfile, edgeProfile, enProfile,
  isKhmer, EN_VOICE, EN_RATE
} from '../lib/tts.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public');
const audioRoot = path.join(root, 'audio');
const STATIC = ['index.html', 'peg.html', 'adventure.html', 'khmer-book.html', 'english.html', 'record.html', 'sw.js', 'manifest.webmanifest', 'assets', 'icons', 'audio'];
const sleep = ms => new Promise(r => setTimeout(r, ms));

let FFMPEG = 'ffmpeg';
try { FFMPEG = (await import('ffmpeg-static')).default || 'ffmpeg'; } catch (e) { /* use system ffmpeg */ }

function toMp3(wav) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-'));
  const a = path.join(tmp, 'in.wav'), b = path.join(tmp, 'out.mp3');
  fs.writeFileSync(a, wav);
  execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', a, '-af',
    'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,adelay=60,apad=pad_dur=0.12,loudnorm=I=-16:TP=-1.5',
    '-ar', '24000', '-ac', '1', '-b:a', '96k', b]);
  const mp3 = fs.readFileSync(b);
  fs.rmSync(tmp, { recursive: true, force: true });
  return mp3;
}

// 1) copy static files
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const f of STATIC) {
  const src = path.join(root, f);
  if (fs.existsSync(src)) fs.cpSync(src, path.join(out, f), { recursive: true });
}
const audioOut = path.join(out, 'audio');
fs.mkdirSync(audioOut, { recursive: true });

// 2) every phrase the games speak
const sandbox = { globalThis: {} };
sandbox.window = sandbox.globalThis;
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/khmer-data.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/book-data.js'), 'utf8'), sandbox);
const { KHMER_DATA, KHMER_PHRASES, BOOK } = sandbox.globalThis;
const texts = new Set();
for (const i of KHMER_DATA) { texts.add(i.letter); texts.add(i.word); }
for (const v of Object.values(KHMER_PHRASES)) (Array.isArray(v) ? v : [v]).forEach(t => texts.add(t.trim()));
for (const t of BOOK.bookSpeechTexts()) if (t) texts.add(t);

const fileFor = (profile, text) =>
  'tts-' + crypto.createHash('sha1').update(`${profile}|${text}`).digest('hex').slice(0, 12) + '.mp3';
const have = f => fs.existsSync(path.join(audioRoot, f)) || fs.existsSync(path.join(audioOut, f));

// Teacher recordings uploaded to recordings/ (from record.html export) → clean MP3 (trim + even loudness)
//   • loose files: recordings/recordings.json + rec-*.webm
//   • or the exported .zip uploaded as-is (newest zip wins for the same word)
const recDir = path.join(root, 'recordings');
const recSrc = {};   // text -> absolute file path
if (fs.existsSync(path.join(recDir, 'recordings.json'))) {
  const m = JSON.parse(fs.readFileSync(path.join(recDir, 'recordings.json'), 'utf8'));
  for (const [t, f] of Object.entries(m)) recSrc[t] = path.join(recDir, path.basename(f));
}
if (fs.existsSync(recDir)) {
  const zips = fs.readdirSync(recDir).filter(f => f.toLowerCase().endsWith('.zip')).sort();
  if (zips.length) {
    const { unzipSync, strFromU8 } = await import('fflate');
    for (const z of zips) {
      try {
        const files = unzipSync(new Uint8Array(fs.readFileSync(path.join(recDir, z))));
        const key = Object.keys(files).find(k => k.endsWith('recordings.json'));
        if (!key) { console.log(`⚠️ ${z}: no recordings.json`); continue; }
        const map = JSON.parse(strFromU8(files[key]));
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rec-'));
        for (const [t, f] of Object.entries(map)) {
          const entry = Object.keys(files).find(k => path.basename(k) === path.basename(f));
          if (!entry) continue;
          const dest = path.join(dir, path.basename(f));
          fs.writeFileSync(dest, files[entry]);
          recSrc[t] = dest;
        }
        console.log(`📦 ${z}: ${Object.keys(map).length} សំឡេង`);
      } catch (e) { console.log(`❌ ${z}: ${e.message}`); }
    }
  }
}
const recMap = recSrc;
const teacher = {};
let recMade = 0, recFail = 0;
for (const [text, srcPath] of Object.entries(recMap)) {
  const src = srcPath;
  if (!fs.existsSync(src)) continue;
  const h = crypto.createHash('sha1').update(text).update(fs.readFileSync(src)).digest('hex').slice(0, 12);
  const out = `rec-${h}.mp3`;
  try {
    if (!fs.existsSync(path.join(audioOut, out))) {
      execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', src, '-af',
        'highpass=f=80,silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse,adelay=60,apad=pad_dur=0.12,loudnorm=I=-16:TP=-1.5',
        '-ar', '24000', '-ac', '1', '-b:a', '96k', path.join(audioOut, out)]);
      recMade++;
    }
    teacher[text] = out;
  } catch (e) { recFail++; console.log(`❌ [teacher] ${text}: ${e.message}`); }
}
if (Object.keys(recMap).length) console.log(`🎙️ សំឡេងគ្រូ៖ ${Object.keys(teacher).length}/${Object.keys(recMap).length} (បំប្លែងថ្មី ${recMade}, បរាជ័យ ${recFail})`);

// Teacher recordings always win (also older non tts-* entries in audio/manifest.json)
const committed = fs.existsSync(path.join(audioRoot, 'manifest.json'))
  ? JSON.parse(fs.readFileSync(path.join(audioRoot, 'manifest.json'), 'utf8')) : {};
const own = {};
for (const [t, f] of Object.entries(committed)) if (!f.startsWith('tts-') && have(f)) own[t] = f;
Object.assign(own, teacher);
const todoAll = [...texts].filter(t => !own[t]);
const todo = todoAll.filter(isKhmer);          // Khmer: Gemini or Microsoft ស្រីមុំ
const todoEn = todoAll.filter(t => !isKhmer(t)); // English: Microsoft child voice

// 3) Premium Khmer voice pass (Kiri TTS, else Gemini). Sets already in audio/ are reused even without a key.
const VOX = JSON.parse(fs.readFileSync(path.join(root, 'voice-config.json'), 'utf8')).voxcpm;
const PREMIUM = [
  // VoxCPM2 files are generated by scripts/voxcpm_gen.py (GitHub Actions); here they are only picked up
  { name: 'voxcpm', profile: `voxcpm|${VOX.model}|${VOX.voiceId}`, enabled: false, synth: null, pace: 0 },
  { name: 'kiri', profile: kiriProfile(), enabled: hasKiri(), synth: synthKiri, pace: Number(process.env.KIRI_PACE_MS || 700) },
  { name: 'gemini', profile: geminiProfile(), enabled: hasGemini(), synth: synthGemini, pace: Number(process.env.GEMINI_PACE_MS || 6500) }
];
let gemFiles = {}, gemMade = 0, gemFail = 0, premiumName = '';
for (const eng of PREMIUM) {
  const files = {};
  for (const text of todo) { const f = fileFor(eng.profile, text); if (have(f)) files[text] = f; }
  if (eng.enabled) {
    for (const text of todo) {
      if (files[text]) continue;
      const f = fileFor(eng.profile, text);
      try {
        const { audio, mime } = await eng.synth(text);
        fs.writeFileSync(path.join(audioOut, f), /mpeg|mp3/i.test(mime) ? audio : toMp3(audio));
        files[text] = f; gemMade++;
        console.log(`✅ [${eng.name}] ${text}`);
        if (eng.pace && !process.env.TTS_NO_DELAY) await sleep(eng.pace);
      } catch (err) {
        gemFail++;
        console.log(`❌ [${eng.name}] ${text}: ${err.message}`);
        if (err.daily) { console.log(`⛔ ${eng.name}: stopped — run again later to finish.`); break; }
      }
    }
  }
  const complete = todo.length > 0 && todo.every(t => files[t]);
  if (complete || eng.enabled || Object.keys(files).length) {
    if (!premiumName || complete) { gemFiles = files; premiumName = eng.name; }
  }
  if (complete) break;
}
const geminiComplete = todo.length > 0 && todo.every(t => gemFiles[t]);
const premiumProfile = (PREMIUM.find(e => e.name === premiumName) || PREMIUM[0]).profile;

// 4) Microsoft Edge (only needed when Gemini isn't complete)
const manifest = { ...own };
let edgeMade = 0, edgeFail = 0;
if (geminiComplete) {
  Object.assign(manifest, gemFiles);
} else {
  const ep = edgeProfile();
  for (const text of todo) {
    const f = fileFor(ep, text);
    if (have(f)) { manifest[text] = f; continue; }
    try {
      let audio;
      try { audio = await synthEdge(text); } catch (e) { audio = await synthGoogle(text); }
      fs.writeFileSync(path.join(audioOut, f), audio);
      manifest[text] = f; edgeMade++;
      console.log(`✅ [edge] ${text}`);
    } catch (err) { edgeFail++; console.log(`❌ [edge] ${text}: ${err.message}`); }
  }
}
// 5) English (Microsoft en-US child voice)
const enp = enProfile();
let enMade = 0, enFail = 0;
for (const text of todoEn) {
  const f = fileFor(enp, text);
  if (have(f)) { manifest[text] = f; continue; }
  try {
    let audio;
    try { audio = await synthEdge(text, { voice: EN_VOICE, rate: EN_RATE }); } catch (e) { audio = await synthGoogle(text); }
    fs.writeFileSync(path.join(audioOut, f), audio);
    manifest[text] = f; enMade++;
    console.log(`✅ [en] ${text}`);
  } catch (err) { enFail++; console.log(`❌ [en] ${text}: ${err.message}`); }
}
// VoxCPM2 not finished yet but allowPartial: use its files where they exist (rest stays Microsoft)
let partialUsed = 0;
if (!geminiComplete && premiumName === 'voxcpm' && VOX.allowPartial) {
  for (const t of todo) if (gemFiles[t]) { manifest[t] = gemFiles[t]; partialUsed++; }
  if (partialUsed) console.log(`🔀 ប្រើ VoxCPM2 បណ្ដោះអាសន្ន ${partialUsed}/${todo.length} (នៅសល់ប្រើ Microsoft)`);
}
closeTts();

fs.writeFileSync(path.join(audioOut, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
// files worth keeping in the repo: what the manifest uses + partial Gemini progress
fs.writeFileSync(path.join(out, 'audio-keep.json'), JSON.stringify([...new Set([...Object.values(manifest), ...Object.values(gemFiles)])]));

const voice = geminiComplete ? premiumProfile.split('|').slice(0, 3).join(' ') : edgeProfile().split('|').slice(0, 2).join(' ');
console.log(`\nសំឡេងដែលប្រើ៖ ${voice}`);
if (premiumName && (Object.keys(gemFiles).length || hasKiri() || hasGemini())) console.log(`${premiumName}៖ ${Object.keys(gemFiles).length}/${todo.length} (ថ្មី ${gemMade}, បរាជ័យ ${gemFail})${geminiComplete ? ' ✅ គ្រប់ហើយ' : ' — run ម្ដងទៀតដើម្បីបន្ត'}`);
console.log(`Edge ខ្មែរ៖ ថ្មី ${edgeMade}, បរាជ័យ ${edgeFail} • English៖ ថ្មី ${enMade}, បរាជ័យ ${enFail} • សំឡេងគ្រូថតផ្ទាល់ ${Object.keys(own).length} • សរុប ${texts.size}`);
process.exit(0);

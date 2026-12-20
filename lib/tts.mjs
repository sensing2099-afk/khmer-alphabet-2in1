// ម៉ាស៊ីនបង្កើតសំឡេងខ្មែរ (ប្រើដោយ api/tts.js និង scripts/build.mjs)
//  1) Google Gemini 3.8 Flash TTS — ធម្មជាតិបំផុត (ពេលមាន GEMINI_API_KEY)
//  2) Microsoft Edge Neural (km-KH-SreymomNeural / km-KH-PisethNeural)
//  3) Google Translate TTS (km) — ជម្រើសបម្រុងចុងក្រោយ
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export const DEFAULT_VOICE = process.env.TTS_VOICE || 'km-KH-SreymomNeural'; // ស្រី; ប្រុស = km-KH-PisethNeural
export const DEFAULT_RATE = process.env.TTS_RATE || '-15%';                // យឺតបន្តិចសម្រាប់កុមារ
export const EN_VOICE = process.env.TTS_EN_VOICE || 'en-US-AnaNeural';       // English: child voice
export const EN_RATE = process.env.TTS_EN_RATE || '-10%';
export const isKhmer = t => /[\u1780-\u17FF]/.test(t);

const escapeXml = s => s.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

let edge = null;
let edgeVoice = '';
async function edgeClient(voice) {
  if (edge && edgeVoice === voice) return edge;
  if (edge) { try { edge.close(); } catch (e) { /* ignore */ } }
  edge = new MsEdgeTTS({ connectionTimeoutMs: 10000, synthesisTimeoutMs: 20000 });
  await edge.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  edgeVoice = voice;
  return edge;
}

export async function synthEdge(text, { voice = DEFAULT_VOICE, rate = DEFAULT_RATE } = {}) {
  const run = async () => {
    const tts = await edgeClient(voice);
    const { audioStream } = tts.toStream(escapeXml(text), { rate });
    const chunks = [];
    await new Promise((resolve, reject) => {
      audioStream.on('data', c => chunks.push(c));
      audioStream.on('close', resolve);
      audioStream.on('end', resolve);
      audioStream.on('error', reject);
    });
    const buf = Buffer.concat(chunks);
    if (buf.length < 1000) throw new Error('edge: empty audio');
    return buf;
  };
  try { return await run(); }
  catch (err) { edge = null; return await run(); } // reconnect once
}

export async function synthGoogle(text) {
  const url = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' + (isKhmer(text) ? 'km' : 'en') + '&q=' + encodeURIComponent(text);
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      Referer: 'https://translate.google.com/'
    }
  });
  if (!res.ok) throw new Error('google: HTTP ' + res.status);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 500) throw new Error('google: empty audio');
  return buf;
}

/* ---------- Gemini 3.8 Flash TTS ---------- */
export const GEMINI_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
export const GEMINI_VOICE = process.env.GEMINI_VOICE || 'Sulafat'; // Warm; also try Vindemiatrix (Gentle), Achird (Friendly), Charon (Informative, male)
const GEMINI_STYLE = process.env.GEMINI_STYLE ||
  'Native Cambodian (Phnom Penh) Khmer pronunciation. A warm, gentle primary-school teacher reading to young children: slow, very clear, every sound fully articulated, calm and kind.';
const LETTER_STYLE =
  ' This text is a single Khmer consonant letter: say only the letter name once, clearly, as a Khmer teacher does when teaching the alphabet.';

export const hasGemini = () => !!process.env.GEMINI_API_KEY;
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function synthGemini(text, { voice = GEMINI_VOICE, style = GEMINI_STYLE } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('gemini: no GEMINI_API_KEY');
  const isLetter = /^[\u1780-\u17A2]$/.test(text);
  const body = {
    contents: [{ role: 'user', parts: [{ text, speech_metadata: { style: style + (isLetter ? LETTER_STYLE : '') } }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { voice } } }
  };
  for (let attempt = 0; attempt < 8; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (res.status === 429 || res.status >= 500) {
      const errText = await res.text();
      if (/PerDay|per day|daily/i.test(errText)) { const e = new Error('gemini: daily quota reached'); e.daily = true; throw e; }
      const m = errText.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/);
      const waitMs = Math.min(90000, m ? Math.ceil(parseFloat(m[1]) * 1000) + 1500 : 20000 * (attempt + 1));
      console.log(`  ⏳ gemini ${res.status}, waiting ${Math.round(waitMs / 1000)}s`);
      await sleep(waitMs);
      continue;
    }
    if (!res.ok) throw new Error(`gemini: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    const json = await res.json();
    const part = json?.candidates?.[0]?.content?.parts?.find(p => p.inlineData && p.inlineData.data);
    if (!part) throw new Error('gemini: no audio in response');
    const buf = Buffer.from(part.inlineData.data, 'base64');
    if (buf.length < 2000) throw new Error('gemini: empty audio');
    return { audio: buf, mime: part.inlineData.mimeType || 'audio/wav' };
  }
  throw new Error('gemini: rate limited');
}

export const geminiProfile = () => `gemini|${GEMINI_MODEL}|${GEMINI_VOICE}|${GEMINI_STYLE}`;
export const edgeProfile = () => `edge|${DEFAULT_VOICE}|${DEFAULT_RATE}`;
export const enProfile = () => `edge|${EN_VOICE}|${EN_RATE}`;
/** A short id for the voice that will be used — changes when engine/voice/style changes */
export function voiceProfile() { return hasGemini() ? geminiProfile() : edgeProfile(); }

/** Returns { audio: Buffer, engine: 'gemini' | 'edge' | 'google', mime } */
export async function synthKhmer(text, opts = {}) {
  if (hasGemini() && !opts.noGemini && isKhmer(text)) {
    try { const g = await synthGemini(text); return { audio: g.audio, engine: 'gemini', mime: g.mime }; }
    catch (e) { console.warn(String(e.message || e)); }
  }
  const edgeOpts = isKhmer(text) ? opts : { voice: EN_VOICE, rate: EN_RATE, ...opts };
  try { return { audio: await synthEdge(text, edgeOpts), engine: 'edge', mime: 'audio/mpeg' }; }
  catch (e) { return { audio: await synthGoogle(text), engine: 'google', mime: 'audio/mpeg' }; }
}

export function closeTts() { if (edge) { try { edge.close(); } catch (e) { /* ignore */ } edge = null; } }

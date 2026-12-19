// ម៉ាស៊ីនបង្កើតសំឡេងខ្មែរ (ប្រើដោយ api/tts.js និង scripts/build.mjs)
//  1) Microsoft Edge Neural (km-KH-SreymomNeural / km-KH-PisethNeural) — ច្បាស់ ធម្មជាតិ
//  2) Google Translate TTS (km) — ជម្រើសបម្រុង
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export const DEFAULT_VOICE = process.env.TTS_VOICE || 'km-KH-SreymomNeural'; // ស្រី; ប្រុស = km-KH-PisethNeural
export const DEFAULT_RATE = process.env.TTS_RATE || '-15%';                // យឺតបន្តិចសម្រាប់កុមារ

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
  const url = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=km&q=' + encodeURIComponent(text);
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

/** Returns { audio: Buffer, engine: 'edge' | 'google' } */
export async function synthKhmer(text, opts = {}) {
  try { return { audio: await synthEdge(text, opts), engine: 'edge' }; }
  catch (e) { return { audio: await synthGoogle(text), engine: 'google' }; }
}

export function closeTts() { if (edge) { try { edge.close(); } catch (e) { /* ignore */ } edge = null; } }

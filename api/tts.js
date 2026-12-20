// Vercel Serverless Function: GET /api/tts?text=ក
// បង្កើតសំឡេងខ្មែរ (Gemini បើមាន GEMINI_API_KEY → Microsoft Neural → Google)។ Vercel CDN រក្សាទុកចម្លើយនីមួយៗ។
import { synthKhmer } from '../lib/tts.mjs';

const KHMER_ONLY = /^[\u1780-\u17FF\u19E0-\u19FF\s!?.,។៕…\-0-9]+$/;
const ENGLISH_ONLY = /^[A-Za-z0-9\s!?.,'’\-]+$/;

export default async function handler(req, res) {
  const text = String((req.query && req.query.text) || '').trim();
  if (!text || text.length > 180 || !(KHMER_ONLY.test(text) || ENGLISH_ONLY.test(text))) {
    res.status(400).json({ error: 'text must be 1-180 Khmer or English characters' });
    return;
  }
  try {
    const { audio, engine, mime } = await synthKhmer(text);
    res.setHeader('Content-Type', mime || 'audio/mpeg');
    res.setHeader('X-TTS-Engine', engine);
    res.setHeader('Cache-Control', 'public, max-age=604800, s-maxage=31536000, immutable');
    res.status(200).send(audio);
  } catch (err) {
    res.status(502).json({ error: 'tts failed' });
  }
}

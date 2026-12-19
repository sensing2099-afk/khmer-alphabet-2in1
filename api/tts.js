// Vercel Serverless Function: GET /api/tts?text=ក
// ទាញសំឡេងអានភាសាខ្មែរ (Google, km) ហើយផ្ញើត្រឡប់ជា MP3។
// Vercel CDN រក្សាទុក (cache) ចម្លើយនីមួយៗរយៈពេលយូរ ដូច្នេះពាក្យដដែលមិនចាំបាច់ទាញម្ដងទៀតទេ។

const KHMER_ONLY = /^[\u1780-\u17FF\u19E0-\u19FF\s!?.,។៕…\-0-9]+$/;

export default async function handler(req, res) {
  const text = String((req.query && req.query.text) || '').trim();

  if (!text || text.length > 180 || !KHMER_ONLY.test(text)) {
    res.status(400).json({ error: 'text must be 1-180 Khmer characters' });
    return;
  }

  const url =
    'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=km&q=' +
    encodeURIComponent(text);

  try {
    const upstream = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        Referer: 'https://translate.google.com/'
      }
    });
    if (!upstream.ok) {
      res.status(502).json({ error: 'tts upstream ' + upstream.status });
      return;
    }
    const audio = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=604800, s-maxage=31536000, immutable');
    res.status(200).send(audio);
  } catch (err) {
    res.status(502).json({ error: 'tts fetch failed' });
  }
}

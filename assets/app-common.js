/* =========================================================
 * កូដរួម៖ សំឡេងអានខ្មែរ (Voice), សំឡេងល្បែង (Sfx), ការរក្សាទុក (Progress)
 *
 * លំដាប់ប្រភពសំឡេងអានខ្មែរ (ច្បាស់បំផុត → ចុងក្រោយ)៖
 *   1) ឯកសារ MP3 ក្នុង /audio — សំឡេង Neural ខ្មែរ (Microsoft ស្រីមុំ) បង្កើតពេល Vercel build
 *      ឬសំឡេងគ្រូថតផ្ទាល់
 *   2) /api/tts  — Vercel function បង្កើតសំឡេង Neural ខ្មែរភ្លាមៗ (បម្រុងដោយ Google)
 *   3) Google TTS ផ្ទាល់ពី browser (ពេលបើកជា file:// ឬ API មិនដំណើរការ)
 *   4) speechSynthesis របស់ឧបករណ៍ (ចុងក្រោយ — ច្រើនតែគ្មានសំឡេងខ្មែរ)
 * ========================================================= */
(function (g) {
  'use strict';

  /* ---------- Helpers ---------- */
  const KH_DIGITS = '០១២៣៤៥៦៧៨៩';
  const toKhmerNum = n => String(n).replace(/[0-9]/g, d => KH_DIGITS[d]);
  const shuffle = arr => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- Progress (រក្សាទុកក្នុង browser) ---------- */
  const STORE_KEY = 'khmer-alphabet-app:v1';
  const freshData = () => ({ stars: 0, stickers: ['ក'], muted: false, useLocalVoice: true });
  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return Object.assign(freshData(), saved);
    } catch (e) { return freshData(); }
  }
  const Progress = {
    data: loadData(),
    reload() { this.data = loadData(); },
    save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(this.data)); } catch (e) { /* private mode */ } },
    get stars() { return this.data.stars; },
    addStars(n) { this.data.stars += n; this.save(); return this.data.stars; },
    hasSticker(l) { return this.data.stickers.includes(l); },
    addSticker(l) { if (!this.hasSticker(l)) { this.data.stickers.push(l); this.save(); } },
    get muted() { return this.data.muted; },
    setMuted(v) { this.data.muted = !!v; this.save(); if (v) Voice.stop(); },
    reset() { const m = this.data.muted; this.data = freshData(); this.data.muted = m; this.save(); }
  };

  /* ---------- Sfx (Web Audio — គ្មានឯកសារខាងក្រៅ) ---------- */
  let ctx = null;
  function audioCtx() {
    if (!ctx) {
      const AC = g.AudioContext || g.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, type, duration, delay = 0, vol = 0.2, slideTo = null) {
    if (Progress.muted) return;
    const c = audioCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  /* ---------- Teacher recordings (IndexedDB, on this device) ---------- */
  const RecStore = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      if (!('indexedDB' in g)) return rej(new Error('no idb'));
      const r = indexedDB.open('khmer-teacher-voice', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('rec');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
    const tx = async (mode, fn) => {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction('rec', mode);
        const out = fn(t.objectStore('rec'));
        t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
        t.onerror = () => rej(t.error);
      });
    };
    return {
      keys: () => tx('readonly', s => s.getAllKeys()).catch(() => []),
      get: text => tx('readonly', s => s.get(text)).catch(() => null),
      put: (text, rec) => tx('readwrite', s => s.put(rec, text)),
      del: text => tx('readwrite', s => s.delete(text)),
      all: async () => { const ks = await RecStore.keys(); const out = []; for (const k of ks) out.push([k, await RecStore.get(k)]); return out; }
    };
  })();

  /* ---------- Voice (សំឡេងអានខ្មែរ) ---------- */
  const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
  const isKhmerText = t => /[\u1780-\u17FF]/.test(t);
  const googleUrl = t =>
    'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' + (isKhmerText(t) ? 'km' : 'en') + '&q=' + encodeURIComponent(t);

  const Voice = {
    rate: 1.0,             // MP3/API បានបន្ថយល្បឿនរួចហើយ (-15%) ពេលបង្កើត
    googleRate: 0.9,       // Google ផ្ទាល់៖ បន្ថយល្បឿននៅលើ browser
    manifest: {},          // { "ក": "a1b2c3.mp3", ... }
    apiOk: isHttp,
    googleOk: true,
    speaking: false,
    lastSource: '',        // 'local' | 'mp3' | 'api' | 'google' | 'device' | ''
    localKeys: new Set(),  // texts recorded by a teacher on this device
    _el: null,
    _token: 0,
    _finish: null,
    _blobs: new Map()
  };

  RecStore.keys().then(ks => { ks.forEach(k => Voice.localKeys.add(k)); }).catch(() => {});

  if (isHttp) {
    fetch('audio/manifest.json', { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : {}))
      .then(m => { Voice.manifest = m || {}; })
      .catch(() => {});
  }

  function el() {
    if (!Voice._el) {
      Voice._el = new Audio();
      Voice._el.preload = 'auto';
    }
    return Voice._el;
  }

  function sourcesFor(text) {
    const list = [];
    if (Progress.data.useLocalVoice !== false && Voice.localKeys.has(text)) list.push({ kind: 'local', src: 'idb:' + text });
    const file = Voice.manifest[text];
    if (file) list.push({ kind: 'mp3', src: 'audio/' + file });
    if (Voice.apiOk) list.push({ kind: 'api', src: '/api/tts?text=' + encodeURIComponent(text) });
    if (Voice.googleOk) list.push({ kind: 'google', src: googleUrl(text) });
    return list;
  }

  // Same-origin audio → fetch as blob (cacheable offline by the service worker, no Range issues)
  async function resolveSrc(src) {
    if (/^https?:/i.test(src)) return src;
    if (src.startsWith('idb:')) {
      const rec = await RecStore.get(src.slice(4));
      if (!rec || !rec.blob) throw new Error('no recording');
      return URL.createObjectURL(rec.blob);
    }
    if (Voice._blobs.has(src)) return Voice._blobs.get(src);
    const r = await fetch(src);
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !/audio|mpeg|octet-stream/i.test(type)) throw new Error('bad audio ' + r.status);
    const url = URL.createObjectURL(await r.blob());
    Voice._blobs.set(src, url);
    return url;
  }

  function playSrc(src, rate) {
    return new Promise(resolve => {
      const a = el();
      let done = false;
      const finish = result => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        a.onended = a.onerror = a.onplaying = null;
        if (Voice._finish === finish) Voice._finish = null;
        resolve(result);
      };
      Voice._finish = finish;
      const timer = setTimeout(() => finish(false), 9000);
      a.onplaying = () => clearTimeout(timer);
      a.onended = () => finish(true);
      a.onerror = () => finish(false);
      a.defaultPlaybackRate = rate;
      a.src = src;
      a.playbackRate = rate;
      try { a.preservesPitch = true; } catch (e) { /* old browsers */ }
      const p = a.play();
      if (p && p.catch) {
        p.catch(err => finish(err && err.name === 'NotAllowedError' ? 'blocked' : err && err.name === 'AbortError' ? 'aborted' : false));
      }
    });
  }

  function speakDevice(text) {
    return new Promise(resolve => {
      if (!('speechSynthesis' in g)) return resolve();
      const u = new SpeechSynthesisUtterance(text);
      const km = isKhmerText(text);
      u.lang = km ? 'km-KH' : 'en-US';
      u.rate = 0.85;
      const v = speechSynthesis.getVoices().find(x => km ? (/^km/i.test(x.lang) || /khmer/i.test(x.name)) : /^en/i.test(x.lang));
      if (v) u.voice = v;
      const t = setTimeout(resolve, 5000);
      u.onend = u.onerror = () => { clearTimeout(t); resolve(); };
      speechSynthesis.speak(u);
    });
  }

  async function playOne(text, token) {
    for (const s of sourcesFor(text)) {
      if (token !== Voice._token) return;
      let result = false;
      try {
        const src = await resolveSrc(s.src);
        if (token !== Voice._token) return;
        result = await playSrc(src, s.kind === 'google' ? Voice.googleRate : Voice.rate);
      } catch (e) { result = false; }
      if (token !== Voice._token) return;
      if (result === true) { Voice.lastSource = s.kind; return; }
      if (s.kind === 'local') continue;
      if (result === 'blocked' || result === 'aborted') return; // browser wants a tap first
      if (s.kind === 'api') Voice.apiOk = false;
      if (s.kind === 'google') Voice.googleOk = false;
    }
    if (token === Voice._token) {
      Voice.lastSource = 'device';
      await speakDevice(text);
    }
  }

  /** និយាយឃ្លាមួយ ឬច្រើនតាមលំដាប់ ឧ. Voice.say(['ក', 'កុក']) */
  async function say(parts, { gap = 250, delay = 0 } = {}) {
    if (Progress.muted) return;
    const list = (Array.isArray(parts) ? parts : [parts]).filter(Boolean).map(s => String(s).trim());
    stop();
    const token = ++Voice._token;
    if (delay) await wait(delay);
    if (token !== Voice._token) return;
    Voice.speaking = true;
    for (let i = 0; i < list.length; i++) {
      if (token !== Voice._token) break;
      await playOne(list[i], token);
      if (i < list.length - 1) await wait(gap);
    }
    if (token === Voice._token) Voice.speaking = false;
  }

  function stop() {
    Voice._token++;
    Voice.speaking = false;
    if (Voice._finish) Voice._finish('aborted');
    if (Voice._el) Voice._el.pause();
    if ('speechSynthesis' in g) speechSynthesis.cancel();
  }

  /** ទាញសំឡេងទុកជាមុន ដើម្បីឱ្យលេងភ្លាមៗ */
  function preload(texts) {
    (texts || []).forEach(t => {
      const first = sourcesFor(t).find(s => s.kind !== 'google' && s.kind !== 'local');
      if (first) resolveSrc(first.src).catch(() => {});
    });
  }

  // iOS / Android: unlock audio on the first tap
  let unlocked = false;
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    audioCtx();
    try {
      const a = el();
      a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignore */ }
    if ('speechSynthesis' in g) speechSynthesis.getVoices();
  }
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
    g.addEventListener(ev, unlock, { once: true, passive: true, capture: true }));
  if ('speechSynthesis' in g) speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();

  /* ---------- Service worker (offline / install as app) ---------- */
  if ('serviceWorker' in navigator && isHttp) {
    g.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  g.App = {
    toKhmerNum, shuffle, wait, tone, Progress, RecStore,
    Voice: Object.assign(Voice, { say, stop, preload }),
    randomPraise: () => g.KHMER_PHRASES.praise[Math.floor(Math.random() * g.KHMER_PHRASES.praise.length)]
  };
})(window);

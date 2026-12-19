/* =========================================================
 * ទិន្នន័យព្យញ្ជនៈខ្មែរទាំង ៣៣ តួ (ប្រើរួមគ្នាដោយកម្មវិធីទាំងពីរ)
 * Based on KA-PG1-C ល្បែងជ្រើសរើសព្យញ្ជនៈ (Khmer Alphabet Peg Game)
 * ========================================================= */
(function (g) {
  'use strict';

  const KOK_SVG = `<svg viewBox="0 0 120 120" class="w-24 h-24 sm:w-28 sm:h-28">
      <circle cx="60" cy="60" r="54" fill="#E0F2FE"/>
      <path d="M25 100 Q60 106 95 100" stroke="#38BDF8" stroke-width="4" fill="none" stroke-linecap="round"/>
      <line x1="55" y1="78" x2="52" y2="100" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
      <line x1="66" y1="78" x2="68" y2="100" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="62" cy="66" rx="22" ry="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <path d="M52 62 Q68 58 78 68 Q64 74 52 62 Z" fill="#F1F5F9" stroke="#94A3B8" stroke-width="1.5"/>
      <path d="M45 64 Q36 45 48 30" stroke="#FFFFFF" stroke-width="10" fill="none" stroke-linecap="round"/>
      <circle cx="50" cy="28" r="9" fill="#FFFFFF"/>
      <polygon points="57,26 82,29 57,32" fill="#F97316"/>
      <circle cx="52" cy="26" r="2" fill="#0F172A"/>
      <path d="M44 22 Q34 18 30 24" stroke="#94A3B8" stroke-width="2" fill="none" stroke-linecap="round"/>
    </svg>`;

  const KHMER_DATA = [
    { letter: 'ក', word: 'កុក', rest: 'ុក', world: 0, visual: KOK_SVG, distractors: ['ខ', 'គ', 'ឃ', 'ត'] },
    { letter: 'ខ', word: 'ខ្លា', rest: '្លា', world: 0, visual: '🐯', distractors: ['ក', 'ឃ', 'គ', 'ឧ'] },
    { letter: 'គ', word: 'គោ', rest: 'ោ', world: 0, visual: '🐮', distractors: ['ក', 'ឃ', 'ង', 'ព'] },
    { letter: 'ឃ', word: 'ឃ្មុំ', rest: '្មុំ', world: 0, visual: '🐝', distractors: ['គ', 'ខ', 'ង', 'ឈ'] },
    { letter: 'ង', word: 'ងាវ', rest: 'ាវ', world: 0, visual: '🐚', distractors: ['ច', 'គ', 'ឃ', 'រ'] },
    { letter: 'ច', word: 'ចាប', rest: 'ាប', world: 0, visual: '🐦', distractors: ['ឆ', 'ង', 'ជ', 'ថ'] },
    { letter: 'ឆ', word: 'ឆ័ត្រ', rest: '័ត្រ', world: 0, visual: '☂️', distractors: ['ច', 'ជ', 'ឈ', 'ថ'] },
    { letter: 'ជ', word: 'ជី', rest: 'ី', world: 0, visual: '🌿', distractors: ['ច', 'ឆ', 'ឈ', 'ញ'] },
    { letter: 'ឈ', word: 'ឈើ', rest: 'ើ', world: 0, visual: '🌳', distractors: ['ជ', 'ញ', 'ឃ', 'ឆ'] },
    { letter: 'ញ', word: 'ញញួរ', rest: 'ញួរ', world: 0, visual: '🔨', distractors: ['ឈ', 'ដ', 'ណ', 'យ'] },

    { letter: 'ដ', word: 'ដំរី', rest: 'ំរី', world: 1, visual: '🐘', distractors: ['ឋ', 'ត', 'ឌ', 'ណ'] },
    { letter: 'ឋ', word: 'ឋានីយ', rest: 'ានីយ', world: 1, visual: '🚉', distractors: ['ដ', 'ឌ', 'ឍ', 'ថ'] },
    { letter: 'ឌ', word: 'ឌុកឌឿ', rest: 'ុកឌឿ', world: 1, visual: '🐛', distractors: ['ដ', 'ឋ', 'ឍ', 'ទ'] },
    { letter: 'ឍ', word: 'ឍាមរា', rest: 'ាមរា', world: 1, visual: '🦢', distractors: ['ឋ', 'ឌ', 'ណ', 'ឃ'] },
    { letter: 'ណ', word: 'ណែម', rest: 'ែម', world: 1, visual: '🌯', distractors: ['ន', 'ញ', 'ដ', 'ឍ'] },
    { letter: 'ត', word: 'ត្រី', rest: '្រី', world: 1, visual: '🐟', distractors: ['ដ', 'ថ', 'ទ', 'ក'] },
    { letter: 'ថ', word: 'ថ្ងៃ', rest: '្ងៃ', world: 1, visual: '☀️', distractors: ['ត', 'ទ', 'ធ', 'ឆ'] },
    { letter: 'ទ', word: 'ទំពាំង', rest: 'ំពាំង', world: 1, visual: '🎋', distractors: ['ត', 'ថ', 'ធ', 'ន'] },
    { letter: 'ធ', word: 'ធ្មេញ', rest: '្មេញ', world: 1, visual: '🦷', distractors: ['ទ', 'ន', 'ថ', 'ភ'] },
    { letter: 'ន', word: 'នំ', rest: 'ំ', world: 1, visual: '🧁', distractors: ['ណ', 'ធ', 'ប', 'ទ'] },

    { letter: 'ប', word: 'បង្កង', rest: 'ង្កង', world: 2, visual: '🦞', distractors: ['ផ', 'ព', 'ន', 'ហ'] },
    { letter: 'ផ', word: 'ផឹក', rest: 'ឹក', world: 2, visual: '🥤', distractors: ['ប', 'ព', 'ភ', 'ថ'] },
    { letter: 'ព', word: 'ពីងពាង', rest: 'ីងពាង', world: 2, visual: '🕷️', distractors: ['ប', 'ផ', 'ភ', 'គ'] },
    { letter: 'ភ', word: 'ភ្នំ', rest: '្នំ', world: 2, visual: '⛰️', distractors: ['ព', 'ផ', 'ម', 'ធ'] },
    { letter: 'ម', word: 'មាន់', rest: 'ាន់', world: 2, visual: '🐔', distractors: ['ភ', 'យ', 'ន', 'វ'] },
    { letter: 'យ', word: 'យំ', rest: 'ំ', world: 2, visual: '😭', distractors: ['ម', 'រ', 'ញ', 'ឡ'] },
    { letter: 'រ', word: 'រុយ', rest: 'ុយ', world: 2, visual: '🪰', distractors: ['យ', 'ល', 'វ', 'ង'] },
    { letter: 'ល', word: 'លលក', rest: 'លក', world: 2, visual: '🕊️', distractors: ['រ', 'វ', 'ស', 'ឡ'] },
    { letter: 'វ', word: 'វែក', rest: 'ែក', world: 2, visual: '🥄', distractors: ['រ', 'ល', 'ស', 'ព'] },

    { letter: 'ស', word: 'សេះ', rest: 'េះ', world: 3, visual: '🐴', distractors: ['ល', 'ហ', 'អ', 'វ'] },
    { letter: 'ហ', word: 'ហាល', rest: 'ាល', world: 3, visual: '👕', distractors: ['ស', 'ឡ', 'អ', 'ប'] },
    { letter: 'ឡ', word: 'ឡាន', rest: 'ាន', world: 3, visual: '🚗', distractors: ['ល', 'ហ', 'អ', 'យ'] },
    { letter: 'អ', word: 'អណ្ដើក', rest: 'ណ្ដើក', world: 3, visual: '🐢', distractors: ['ស', 'ហ', 'ឡ', 'ឧ'] }
  ];

  /* ឃ្លាដែលកម្មវិធីនិយាយ (ប្រើក្នុង scripts/generate-audio.mjs ផងដែរ) */
  const PHRASES = {
    praise: ['ពូកែណាស់!', 'ត្រឹមត្រូវហើយ!', 'ឆ្លាតមែនទែន!', 'អស្ចារ្យណាស់!'],
    tryAgain: 'មិនទាន់ត្រូវទេ សាកល្បងម្ដងទៀត!',
    victory: 'អបអរសាទរ! កូនពិតជាឆ្លាតណាស់!',
    newSticker: 'អបអរសាទរ! កូនទទួលបាន',
    welcome: 'សួស្ដីកូនឆ្លាត! តោះរៀនព្យញ្ជនៈខ្មែរ!'
  };

  g.KHMER_DATA = KHMER_DATA;
  g.KHMER_PHRASES = PHRASES;
})(typeof window !== 'undefined' ? window : globalThis);

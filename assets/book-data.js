/* =========================================================
 * ទិន្នន័យសៀវភៅ ២ ក្បាល
 *  1) សៀវភៅជំនួយភាសាខ្មែរ ថ្នាក់ទី១ ភាគ១ (ក្រសួងអប់រំ យុវជន និងកីឡា)
 *  2) English Grade 1 (Teacher's student group 1)
 * ========================================================= */
(function (g) {
  'use strict';

  /* ---------- 1) សៀវភៅជំនួយភាសាខ្មែរ ---------- */

  // ស្រៈនិស្ស័យទាំង ២៣ តាមលំដាប់សៀវភៅ (ា ដល់ ោះ)
  const KH_VOWELS = [
    { v: 'ា', name: 'ស្រៈអា' }, { v: 'ិ', name: 'ស្រៈអិ' }, { v: 'ី', name: 'ស្រៈអី' },
    { v: 'ឹ', name: 'ស្រៈអឹ' }, { v: 'ឺ', name: 'ស្រៈអឺ' }, { v: 'ុ', name: 'ស្រៈអុ' },
    { v: 'ូ', name: 'ស្រៈអូ' }, { v: 'ួ', name: 'ស្រៈអួ' }, { v: 'ើ', name: 'ស្រៈអើ' },
    { v: 'ឿ', name: 'ស្រៈអឿ' }, { v: 'ៀ', name: 'ស្រៈអៀ' }, { v: 'េ', name: 'ស្រៈអេ' },
    { v: 'ែ', name: 'ស្រៈអែ' }, { v: 'ៃ', name: 'ស្រៈអៃ' }, { v: 'ោ', name: 'ស្រៈអោ' },
    { v: 'ៅ', name: 'ស្រៈអៅ' }, { v: 'ុំ', name: 'ស្រៈអុំ' }, { v: 'ំ', name: 'ស្រៈអំ' },
    { v: 'ាំ', name: 'ស្រៈអាំ' }, { v: 'ះ', name: 'ស្រៈអះ' }, { v: 'ុះ', name: 'ស្រៈអុះ' },
    { v: 'េះ', name: 'ស្រៈអេះ' }, { v: 'ោះ', name: 'ស្រៈអោះ' }
  ];

  // ផ្នែកនៃសៀវភៅ (ព្យញ្ជនៈសម្រាប់តារាងផ្សំស្រៈ)
  const BOOK_PARTS = [
    { id: 'p1', title: 'ផ្នែកទី១៖ ក ខ ច ឆ', note: 'ព្យញ្ជនៈពួក «អ»', consonants: ['ក', 'ខ', 'ច', 'ឆ'] },
    { id: 'p3', title: 'ផ្នែកទី៣៖ គ ជ ទ ល', note: 'ព្យញ្ជនៈពួក «អ៊»', consonants: ['គ', 'ជ', 'ទ', 'ល'] },
    { id: 'p2', title: 'ផ្នែកទី២៖ ពួក «អ»', note: 'ក ដល់ អ', consonants: ['ក', 'ខ', 'ច', 'ឆ', 'ដ', 'ឋ', 'ណ', 'ត', 'ថ', 'ប', 'ផ', 'ស', 'ហ', 'ឡ', 'អ'] },
    { id: 'p4', title: 'ផ្នែកទី៤៖ ពួក «អ៊»', note: 'គ ដល់ វ', consonants: ['គ', 'ឃ', 'ង', 'ជ', 'ឈ', 'ញ', 'ឌ', 'ឍ', 'ទ', 'ធ', 'ន', 'ព', 'ភ', 'ម', 'យ', 'រ', 'ល', 'វ'] }
  ];

  // អត្ថបទខ្លី (ការអានអត្ថបទខ្លី) — ចុចលើបន្ទាត់ដើម្បីស្ដាប់
  const KH_READINGS = [
    { title: 'ខាខា', lesson: 'ស្រៈ ា', pic: '🐍', lines: ['ខាខាឆា 🥬', 'ខាខាឆា 🦐', 'ខាខាឆា 🍜', 'ខាខាឆា 🍚'] },
    { title: 'កិកិ', lesson: 'ស្រៈ ិ', pic: '🐥', lines: ['កិកិឆា 🍄', 'កិកិឆា 🍜', 'កិកិឆា 🥓', 'កិកិឆា 🍆'] },
    { title: 'កុកុ', lesson: 'មេរៀនទី៥ ក', pic: '🐭', lines: ['កុកុកកេរតី។', 'កុកុកកេរកកោះ។'] },
    { title: 'ខាកែខខះ', lesson: 'មេរៀនទី៦ ខ', pic: '👧', lines: ['ខាខំខ។', 'ខខះ។', 'ខាខំកែខខះ។', 'ខាឆីខ។'] },
    { title: 'ខោចៅខែ', lesson: 'មេរៀនទី៧ ច', pic: '👖', lines: ['កុកុកកេរខោ។', 'ចែចេះចៀរខោ។', 'ចែចៀរខោ។', 'ចៅខែចាំចែចៀរខោ។'] },
    { title: 'ចៅគាចេះគូរគោ', lesson: 'មេរៀនទី១៦ គ', pic: '🐄', lines: ['តាគីថែគោបា។', 'ចៅគាគូរគោបា។', 'ចៅគាគូរគោតាគី។', 'តាគីថា ចៅគាចេះគូរគោ។', 'តាគីសរសើរចៅគា។'] },
    { title: 'ចៅឃាចេះគូរ', lesson: 'មេរៀនទី១៧ ឃ', pic: '🎨', lines: ['ចៅឃាដើរទៅសាលាឃុំ។', 'ចៅឃាគូរសាលាឃុំ។', 'តាឃីទៅសាលាឃុំដែរ។', 'តាឃីថា ចៅឃាចេះគូរ។'] }
  ];

  /* ---------- 2) English Grade 1 ---------- */

  const EN_ALPHABET = [
    { L: 'A', words: [['Apple', '🍎'], ['Avocado', '🥑']] },
    { L: 'B', words: [['Ball', '⚽'], ['Box', '📦'], ['Bee', '🐝']] },
    { L: 'C', words: [['Cat', '🐱'], ['Car', '🚗']] },
    { L: 'D', words: [['Dog', '🐶'], ['Duck', '🦆']] },
    { L: 'E', words: [['Egg', '🥚'], ['Eye', '👁️']] },
    { L: 'F', words: [['Fish', '🐟'], ['Fruit', '🍇']] },
    { L: 'G', words: [['Guitar', '🎸'], ['Grape', '🍇']] },
    { L: 'H', words: [['Horse', '🐴'], ['House', '🏠'], ['Hat', '🎩']] },
    { L: 'I', words: [['Iguana', '🦎'], ['Igloo', '🧊']] },
    { L: 'J', words: [['Jam', '🍯'], ['Juice', '🧃']] },
    { L: 'K', words: [['Kite', '🪁'], ['Key', '🔑']] },
    { L: 'L', words: [['Lamb', '🐑'], ['Lion', '🦁']] },
    { L: 'M', words: [['Moon', '🌙'], ['Monkey', '🐒']] },
    { L: 'N', words: [['Nose', '👃'], ['Nut', '🥜']] },
    { L: 'O', words: [['Orange', '🍊'], ['Ox', '🐂']] },
    { L: 'P', words: [['Pig', '🐷'], ['Pen', '🖊️']] },
    { L: 'Q', words: [['Queen', '👸'], ['Quail', '🐦']] },
    { L: 'R', words: [['Rice', '🍚'], ['Rabbit', '🐰'], ['Rainbow', '🌈']] },
    { L: 'S', words: [['Sun', '☀️'], ['Star', '⭐']] },
    { L: 'T', words: [['Table', '🪑'], ['Tiger', '🐯']] },
    { L: 'U', words: [['Umbrella', '☂️'], ['Uncle', '👨']] },
    { L: 'V', words: [['Van', '🚐'], ['Vegetable', '🥦']] },
    { L: 'W', words: [['Water', '💧'], ['Watch', '⌚']] },
    { L: 'X', words: [['Xylophone', '🎼'], ['Box', '📦']] },
    { L: 'Y', words: [['Yo-yo', '🪀'], ['Yellow', '💛']] },
    { L: 'Z', words: [['Zebra', '🦓'], ['Zoo', '🦁']] }
  ];

  // ប្រយោគសម្រាប់ "Listen and repeat" (កែវេយ្យាករណ៍បន្តិចឱ្យត្រឹមត្រូវ)
  const EN_SENTENCES = [
    { letters: 'I J', text: 'I like jam.' },
    { letters: 'I J', text: 'I live in an igloo.' },
    { letters: 'K L', text: 'I like to fly a kite with my friends.' },
    { letters: 'K L', text: 'I have a lamb.' },
    { letters: 'O P', text: 'Ouksa eats an orange.' },
    { letters: 'O P', text: 'My father has an ox.' },
    { letters: 'O P', text: 'I have a pig.' },
    { letters: 'U V', text: 'Visal drives a van to the market with his uncle.' },
    { letters: 'U V', text: 'He buys some vegetables and an umbrella.' }
  ];

  const EN_NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const EN_ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
    'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth'];
  const ORD_SUFFIX = n => (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

  // [English, ខ្មែរ, emoji/colour]
  const EN_TOPICS = [
    { id: 'days', title: 'Days of the week', km: 'ថ្ងៃក្នុងសប្ដាហ៍', icon: '📅', items: [
      ['Sunday', 'ថ្ងៃអាទិត្យ', '☀️'], ['Monday', 'ថ្ងៃចន្ទ', '🌙'], ['Tuesday', 'ថ្ងៃអង្គារ', '🔥'],
      ['Wednesday', 'ថ្ងៃពុធ', '💧'], ['Thursday', 'ថ្ងៃព្រហស្បតិ៍', '🌳'], ['Friday', 'ថ្ងៃសុក្រ', '⭐'], ['Saturday', 'ថ្ងៃសៅរ៍', '🪐']] },
    { id: 'months', title: 'Months of the year', km: 'ខែក្នុងឆ្នាំ', icon: '🗓️', items: [
      ['January', 'មករា', '1'], ['February', 'កុម្ភៈ', '2'], ['March', 'មីនា', '3'], ['April', 'មេសា', '4'],
      ['May', 'ឧសភា', '5'], ['June', 'មិថុនា', '6'], ['July', 'កក្កដា', '7'], ['August', 'សីហា', '8'],
      ['September', 'កញ្ញា', '9'], ['October', 'តុលា', '10'], ['November', 'វិច្ឆិកា', '11'], ['December', 'ធ្នូ', '12']] },
    { id: 'seasons', title: 'Seasons', km: 'រដូវ', icon: '🌳', items: [
      ['Winter', 'រដូវរងា', '❄️'], ['Spring', 'រដូវផ្ការីក', '🌸'], ['Summer', 'រដូវក្ដៅ', '🍎'], ['Autumn', 'រដូវស្លឹកឈើជ្រុះ', '🍂']] },
    { id: 'colors', title: 'Colors', km: 'ពណ៌', icon: '🎨', items: [
      ['Pink', 'ពណ៌ផ្កាឈូក', '#EC4899'], ['Purple', 'ពណ៌ស្វាយ', '#9333EA'], ['Cyan', 'ពណ៌ខៀវខ្ចី', '#22D3EE'],
      ['Red', 'ពណ៌ក្រហម', '#EF4444'], ['Blue', 'ពណ៌ខៀវ', '#2563EB'], ['Green', 'ពណ៌បៃតង', '#22C55E'],
      ['Black', 'ពណ៌ខ្មៅ', '#111827'], ['Yellow', 'ពណ៌លឿង', '#FACC15'], ['Orange', 'ពណ៌ទឹកក្រូច', '#FB923C'],
      ['Saffron', 'ពណ៌រមៀត', '#F59E0B'], ['Brown', 'ពណ៌ត្នោត', '#92400E'], ['Golden', 'ពណ៌មាស', '#EAB308']] },
    { id: 'time', title: 'Time of the day', km: 'ពេលវេលាក្នុងមួយថ្ងៃ', icon: '⏰', items: [
      ['morning', 'ពេលព្រឹក', '🌅'], ['afternoon', 'ពេលរសៀល', '🚲'], ['evening', 'ពេលល្ងាច', '🍽️'], ['night', 'ពេលយប់', '🌙']] },
    { id: 'weather', title: 'Weather', km: 'អាកាសធាតុ', icon: '🌦️', items: [
      ['rainbow', 'ឥន្ទធនូ', '🌈'], ['rainy', 'ភ្លៀង', '🌧️'], ['foggy', 'អ័ព្ទ', '🌫️'], ['windy', 'ខ្យល់បក់', '🌬️'],
      ['snowy', 'ព្រិលធ្លាក់', '🌨️'], ['partly cloudy', 'មានពពកខ្លះ', '⛅'], ['stormy', 'ព្យុះ', '⛈️'],
      ['tornado', 'ខ្យល់កួច', '🌪️'], ['sunny', 'មានពន្លឺថ្ងៃ', '☀️'], ['cloudy', 'មានពពក', '☁️']] },
    { id: 'family', title: 'My family', km: 'គ្រួសាររបស់ខ្ញុំ', icon: '👨‍👩‍👧‍👦', items: [
      ['Mother', 'ម្ដាយ', '👩'], ['Father', 'ឪពុក', '👨'], ['Grandmother', 'យាយ', '👵'],
      ['Grandfather', 'តា', '👴'], ['Sister', 'បងស្រី/ប្អូនស្រី', '👧'], ['Brother', 'បងប្រុស/ប្អូនប្រុស', '👦']] }
  ];

  const EN_PRAISE = ['Great job!', 'Well done!', 'Excellent!', 'Super!', 'Bingo!'];

  // The traditional alphabet song (public domain)
  const ABC_SONG = ['A B C D E F G', 'H I J K L M N O P', 'Q R S', 'T U V', 'W X Y and Z', "Now I know my ABC's", "Next time won't you sing with me?"];

  /** Every text the book pages speak — used by scripts/build.mjs to pre-generate audio */
  function bookSpeechTexts() {
    const t = new Set();
    for (const v of KH_VOWELS) t.add(v.name);
    for (const p of BOOK_PARTS.filter(p => p.id === 'p1' || p.id === 'p3')) {
      for (const c of p.consonants) for (const v of KH_VOWELS) t.add(c + v.v);
    }
    for (const r of KH_READINGS) { t.add(r.title); r.lines.forEach(l => t.add(stripEmoji(l))); }
    for (const a of EN_ALPHABET) { t.add(a.L); a.words.forEach(w => t.add(w[0])); }
    EN_SENTENCES.forEach(s => t.add(s.text));
    EN_NUMBERS.forEach(n => t.add(n));
    EN_ORDINALS.forEach(n => t.add(n));
    for (const tp of EN_TOPICS) tp.items.forEach(i => t.add(i[0]));
    ABC_SONG.forEach(l => t.add(l));
    EN_PRAISE.forEach(l => t.add(l));
    return [...t];
  }
  function stripEmoji(s) { return s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').trim(); }

  g.BOOK = { KH_VOWELS, BOOK_PARTS, KH_READINGS, EN_ALPHABET, EN_SENTENCES, EN_NUMBERS, EN_ORDINALS, ORD_SUFFIX, EN_TOPICS, ABC_SONG, EN_PRAISE, bookSpeechTexts, stripEmoji };
})(typeof window !== 'undefined' ? window : globalThis);

# ប្រព័ន្ធរៀនព្យញ្ជនៈខ្មែរ ២ ក្នុង ១ (Vercel)

ល្បែងទាំងពីររួមក្នុងប្រព័ន្ធតែមួយ៖
- **index.html** — ទំព័រដើម (ជ្រើសល្បែង, ផ្កាយ/ស្ទីគ័ររួម, សាកល្បងសំឡេង, ដំឡើងជាកម្មវិធី)
- **peg.html** — ល្បែងជ្រើសរើសព្យញ្ជនៈ (ក - អ) + តារាងព្យញ្ជនៈ ៣៣ តួ
- **adventure.html** — ផ្សងព្រេងអក្សរខ្មែរ (ដង្កៀប, ពពុះ, ពងកំណប់, សៀវភៅស្ទីគ័រ)
- **khmer-book.html** — សៀវភៅជំនួយភាសាខ្មែរ ថ្នាក់ទី១ ភាគ១: តារាងផ្សំព្យញ្ជនៈ+ស្រៈ ២៣, ហាត់សរសេរ (គូរតាម), អានអត្ថបទខ្លី, រកតួអក្សរ, បំពេញអក្សរ
- **english.html** — English Grade 1: A–Z, Alphabet song, លេខ 1–20 & ordinal, ថ្ងៃ/ខែ/រដូវ, ពណ៌, ពេលវេលា, អាកាសធាតុ, គ្រួសារ, ល្បែង (Missing letter, Aa match, ABC Bingo, A→Z)
- ទិន្នន័យសៀវភៅ៖ `assets/book-data.js` • សំឡេងអង់គ្លេស៖ Microsoft `en-US-AnaNeural` (សំឡេងកុមារ)

## សំឡេង Gemini 3.8 Flash TTS (ធម្មជាតិបំផុត)
1. GitHub → Settings → Secrets and variables → Actions → **New repository secret**
   `GEMINI_API_KEY` = API key របស់អ្នក (https://aistudio.google.com/apikey)
2. Actions → **Generate Khmer audio** → **Run workflow**
3. GitHub បង្កើត MP3 ទាំង ៧៤ ដោយ Gemini ហើយ commit; Vercel ដាក់ live ដោយខ្លួនឯង

ប្ដូរសំឡេង Gemini៖ Settings → Secrets and variables → Actions → **Variables** → `GEMINI_VOICE`
(ឧ. `Sulafat` កក់ក្ដៅ — លំនាំដើម, `Vindemiatrix` ទន់ភ្លន់, `Achird` រួសរាយ, `Charon` ប្រុស) រួច Run workflow ម្ដងទៀត។
បើគ្មាន key ប្រព័ន្ធប្រើ Microsoft ស្រីមុំ ដូចមុន។

## សំឡេងខ្មែរច្បាស់ (Neural)
- ប្រើសំឡេង **Microsoft Neural ភាសាខ្មែរ** `km-KH-SreymomNeural` (ស្រី) ល្បឿន -15% សម្រាប់កុមារ
- ពេល Vercel build (`npm run build`) វាបង្កើត MP3 សម្រាប់គ្រប់ព្យញ្ជនៈ ពាក្យ និងឃ្លាសរសើរ (~៧៤ ឯកសារ)
  ដូច្នេះកុមារឮសំឡេងភ្លាមៗ ហើយដំណើរការក្រៅបណ្ដាញបានក្រោយបើកលើកដំបូង
- `/api/tts` បង្កើតសំឡេង Neural ភ្លាមៗសម្រាប់ពាក្យថ្មី (បម្រុងដោយ Google)
- ភ្លេងកំដរស្ងាត់ដោយស្វ័យប្រវត្តិពេលកំពុងអាន

**ប្ដូរសំឡេង:** Vercel → Project → Settings → Environment Variables
- `TTS_VOICE` = `km-KH-PisethNeural` (សំឡេងប្រុស) ឬ `km-KH-SreymomNeural` (ស្រី — លំនាំដើម)
- `TTS_RATE` = `-15%` (យឺត) / `0%` (ធម្មតា)

រួច Redeploy។

## សំឡេង VoxCPM2 (សំឡេងខ្មែរដែលកំពុងប្រើ)
ឯកសារ MP3 ខ្មែរនៅក្នុង `audio/`។ ពេលបន្ថែមពាក្យថ្មី៖ GitHub → Actions → **Generate Khmer voice (VoxCPM2)** → **Run workflow**
(មុនពេល run ចប់ ពាក្យថ្មីប្រើសំឡេង Microsoft បណ្ដោះអាសន្ន)។ ការកំណត់សំឡេងនៅក្នុង `voice-config.json`។

## កែពាក្យ/រូបភាព
កែតែឯកសារ `assets/khmer-data.js` — ល្បែងទាំងពីរប្រើទិន្នន័យនេះរួមគ្នា។ ពេល push Vercel បង្កើតសំឡេងថ្មីដោយខ្លួនឯង។

## ចំណាំ
- សំឡេង Neural ប្រើសេវា Read Aloud របស់ Microsoft Edge និង Google translate_tts (មិនមែន API ផ្លូវការ)។ បើថ្ងៃណាមួយឈប់ដំណើរការ MP3 ដែលបង្កើតរួច/commit ក្នុង `audio/` នៅតែលេងបានធម្មតា។
- ផ្កាយ និងស្ទីគ័ររក្សាទុកក្នុង browser នៃឧបករណ៍នីមួយៗ។

"""Generate Khmer speech with VoxCPM2 (open-source, Apache-2.0) on CPU, e.g. on GitHub Actions.

Writes audio/tts-<sha1(profile|text)[:12]>.mp3 — the same names scripts/build.mjs looks for,
so the site switches to VoxCPM2 automatically once every Khmer phrase exists.
Resumable: existing files are skipped; stops cleanly after VOX_MAX_MINUTES.
"""
import hashlib, json, os, subprocess, sys, tempfile, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / 'voice-config.json').read_text(encoding='utf-8'))['voxcpm']
PROFILE = f"voxcpm|{CFG['model']}|{CFG['voiceId']}"
AUDIO = ROOT / 'audio'
REF_DIR = ROOT / 'voice-ref'
REF_WAV = REF_DIR / f"{CFG['voiceId']}.wav"
LIMIT = int(os.environ.get('VOX_LIMIT') or 0)
MAX_MIN = float(os.environ.get('VOX_MAX_MINUTES') or 320)
FFMPEG = os.environ.get('FFMPEG') or 'ffmpeg'
SAMPLES = Path(os.environ.get('VOX_SAMPLES_DIR') or (ROOT / 'vox-samples'))

def fname(text: str) -> str:
    return 'tts-' + hashlib.sha1(f'{PROFILE}|{text}'.encode('utf-8')).hexdigest()[:12] + '.mp3'

def to_mp3(wav_path: str, out_path: Path):
    # gentle trim: keep 80 ms before/after speech so short consonant bursts (ក, ក់) are not cut
    af = ('silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.08,areverse,'
          'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.12,areverse,'
          'apad=pad_dur=0.1')
    subprocess.run([FFMPEG, '-v', 'error', '-y', '-i', wav_path, '-af', af,
                    '-ar', '24000', '-ac', '1', '-b:a', '96k', str(out_path)], check=True)

def main():
    texts = json.loads(subprocess.run(['node', str(ROOT / 'scripts/list-texts.mjs')],
                                      capture_output=True, text=True, check=True).stdout)['km']
    todo = [t for t in texts if not (AUDIO / fname(t)).exists()]
    print(f'VoxCPM2 profile: {PROFILE}\nKhmer phrases: {len(texts)}, missing: {len(todo)}', flush=True)
    if LIMIT:
        todo = todo[:LIMIT]
    if not todo:
        print('Nothing to do.'); return

    import soundfile as sf
    from voxcpm import VoxCPM
    t0 = time.time()
    model = VoxCPM.from_pretrained(CFG['model'], load_denoiser=False, optimize=False, device='cpu')
    sr = model.tts_model.sample_rate
    print(f'model loaded in {time.time() - t0:.0f}s, sr={sr}', flush=True)

    # One fixed reference voice so every phrase sounds like the same teacher
    REF_DIR.mkdir(exist_ok=True)
    if not REF_WAV.exists():
        print('designing reference voice...', flush=True)
        wav = model.generate(text=CFG['design'] + CFG['refText'], cfg_value=CFG['cfg'], inference_timesteps=CFG['steps'])
        sf.write(str(REF_WAV), wav, sr)
    AUDIO.mkdir(exist_ok=True)
    SAMPLES.mkdir(parents=True, exist_ok=True)

    done = 0
    for i, text in enumerate(todo, 1):
        if (time.time() - t0) / 60 > MAX_MIN:
            print(f'⏱ time budget reached — {done} new this run; run again to continue', flush=True); break
        s = time.time()
        try:
            wav = model.generate(text=text, prompt_wav_path=str(REF_WAV), prompt_text=CFG['refText'],
                                 cfg_value=CFG['cfg'], inference_timesteps=CFG['steps'],
                                 retry_badcase=True, retry_badcase_max_times=3)
            import numpy as np
            wav = np.asarray(wav, dtype='float32').reshape(-1)
            peak = float(np.max(np.abs(wav))) if wav.size else 0.0
            if peak > 1e-4:
                wav = wav * (0.89 / peak)          # even loudness across all phrases
            print(f'   raw {wav.size / sr:.2f}s', flush=True)
            with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
                sf.write(tmp.name, wav, sr)
                out = AUDIO / fname(text)
                to_mp3(tmp.name, out)
                if LIMIT:
                    (SAMPLES / f'{i:03d}.mp3').write_bytes(out.read_bytes())
            os.unlink(tmp.name)
            done += 1
            print(f'✅ [{i}/{len(todo)}] {text}  ({time.time() - s:.1f}s)', flush=True)
        except Exception as e:  # keep going
            print(f'❌ {text}: {e}', flush=True)
    print(f'VoxCPM2: {done} new files in {(time.time() - t0) / 60:.1f} min', flush=True)

if __name__ == '__main__':
    sys.exit(main())

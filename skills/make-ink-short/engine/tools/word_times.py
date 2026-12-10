"""Word timings: every word in the voice-over gets its own start and end time, so the jaw moves on every word
and faces change right on the word that carries the feeling. Claude can't listen to audio, Whisper can.

Usage:
  python tools/word_times.py <episode>                       reads voice.mp3, writes word-times.json
  python tools/word_times.py <episode> --script script.txt   also fixes Whisper's spellings with your script's words
Install once:  pip install faster-whisper      (or: pip install openai-whisper)
"""
import difflib
import json
import os
import re
import sys


def load_audio(path):
    """decode with FFmpeg to 16 kHz mono (works with every PyAV version, which faster-whisper's own loader does not)"""
    import subprocess

    import numpy as np

    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vn', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def gpu_dlls():
    """let faster-whisper find NVIDIA's CUDA libraries when they were pip-installed (Windows)"""
    import glob
    import site

    for sp in site.getsitepackages() + [site.getusersitepackages()]:
        for d in glob.glob(os.path.join(sp, 'nvidia', '*', 'bin')):
            try:
                os.add_dll_directory(d)
            except (AttributeError, OSError):
                pass
            os.environ['PATH'] = d + os.pathsep + os.environ['PATH']


def transcribe(path):
    audio = load_audio(path)
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        import whisper

        r = whisper.load_model('small.en').transcribe(audio, word_timestamps=True)
        return [{'w': w['word'].strip(), 's': round(w['start'], 2), 'e': round(w['end'], 2)} for s in r['segments'] for w in s['words']]
    gpu_dlls()
    segs = None
    for device, ct in (('cuda', 'float16'), ('cpu', 'int8')):
        try:
            model = WhisperModel('small.en', device=device, compute_type=ct)
            segs = list(model.transcribe(audio, word_timestamps=True, beam_size=5)[0])
            break
        except Exception:
            if device == 'cpu':
                raise
    return [{'w': w.word.strip(), 's': round(w.start, 2), 'e': round(w.end, 2)} for s in segs for w in s.words]


def fix_with_script(words, script_text):
    norm = lambda s: re.sub(r"[^a-z0-9]", '', s.lower())
    sw = script_text.split()
    a = [norm(w['w']) for w in words]
    b = [norm(x) for x in sw]
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    fixed = 0
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == 'replace' and (i2 - i1) == (j2 - j1):
            for k in range(i2 - i1):
                words[i1 + k]['w'] = sw[j1 + k]
                fixed += 1
        elif tag == 'equal':
            for k in range(i2 - i1):
                words[i1 + k]['w'] = sw[j1 + k]  # keep the script's punctuation and capitals
    return fixed


def main():
    ep = sys.argv[1] if len(sys.argv) > 1 else 'harland'
    d = os.path.join('public', 'episodes', ep)
    meta = json.load(open(os.path.join(d, 'episode.json'), encoding='utf-8'))
    voice = os.path.join(d, meta.get('voice', 'voice.mp3'))
    words = transcribe(voice)
    if '--script' in sys.argv:
        p = sys.argv[sys.argv.index('--script') + 1]
        n = fix_with_script(words, open(p, encoding='utf-8').read())
        print(f'fixed {n} spellings from the script')
    out = os.path.join(d, meta.get('words', 'word-times.json'))
    json.dump(words, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
    dur = words[-1]['e'] if words else 0
    print(f'{out}: {len(words)} words, {dur:.1f} s, {len(words) / max(dur, 1) * 60:.0f} words per minute')


if __name__ == '__main__':
    main()

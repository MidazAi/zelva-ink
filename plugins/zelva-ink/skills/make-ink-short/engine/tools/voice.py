"""The voice from ElevenLabs, made for you (optional). Without an API key, make the voice on elevenlabs.io instead
(Text to Speech, a warm storyteller voice) and save it as public/episodes/<id>/voice.mp3.

Usage (from studio/):
  python tools/voice.py <episode> <script.txt> [--voice VOICE_ID] [--model eleven_multilingual_v2]
Key: put  ELEVENLABS_API_KEY=...  in studio/.env (never share that file), or set it as an environment variable.
It writes public/episodes/<episode>/voice.mp3 and stops if that file already exists (pass --force to replace it).
Then run  python tools/word_times.py <episode> --script <script.txt>
"""
import json
import os
import sys
import urllib.request

DEFAULT_VOICE = 'JBFqnCBsd6RMkjVDRZzb'  # "George": a warm British storyteller from ElevenLabs' default library; pick your own


def key():
    k = os.environ.get('ELEVENLABS_API_KEY')
    if not k and os.path.exists('.env'):
        for line in open('.env', encoding='utf-8'):
            if line.startswith('ELEVENLABS_API_KEY='):
                k = line.split('=', 1)[1].strip().strip('"')
    return k


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    ep, script = sys.argv[1], sys.argv[2]
    opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
    out = os.path.join('public', 'episodes', ep, 'voice.mp3')
    if os.path.exists(out) and '--force' not in sys.argv:
        sys.exit(f'{out} already exists: keep it, or pass --force to make a new one.')
    k = key()
    if not k:
        sys.exit('No ElevenLabs API key. Add ELEVENLABS_API_KEY=... to studio/.env, or make the voice on elevenlabs.io and save it as ' + out)
    text = ' '.join(l.strip() for l in open(script, encoding='utf-8') if l.strip())
    body = json.dumps({
        'text': text,
        'model_id': opt('--model', 'eleven_multilingual_v2'),
        'voice_settings': {'stability': 0.45, 'similarity_boost': 0.8, 'style': 0.25, 'use_speaker_boost': True},
    }).encode()
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{opt('--voice', DEFAULT_VOICE)}?output_format=mp3_44100_128",
        data=body, headers={'xi-api-key': k, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'}, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            data = r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f'ElevenLabs said {e.code}: {e.read().decode(errors="ignore")[:300]}')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'wb').write(data)
    print(f'{out} ({len(data) / 1e6:.1f} MB, {len(text.split())} words). Next: python tools/word_times.py {ep} --script {script}')


if __name__ == '__main__':
    main()

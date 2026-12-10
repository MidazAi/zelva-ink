"""Checks that everything the kit needs is installed. Run from studio/:  python tools/check_setup.py
Exit code 0 = ready. It only reads; it installs nothing."""
import importlib.util
import os
import shutil
import subprocess
import sys

ok = True


def row(name, good, fix=''):
    global ok
    ok &= good
    print(f"{'OK ' if good else 'MISSING'}  {name}" + ('' if good else f'   ->  {fix}'))


def ver(cmd):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=20).stdout.strip().splitlines()[0]
    except Exception:
        return ''


node = ver(['node', '-v'])
row(f'Node.js {node}', node.startswith('v') and int(node[1:].split('.')[0]) >= 18, 'install the LTS from nodejs.org, then restart')
row(f'Python {sys.version.split()[0]}', sys.version_info >= (3, 9), 'install Python 3 from python.org (tick "Add python.exe to PATH")')
row('FFmpeg', bool(shutil.which('ffmpeg')), 'Windows: winget install Gyan.FFmpeg   Mac: brew install ffmpeg')
for mod, pip in [('numpy', 'numpy'), ('PIL', 'pillow')]:
    row(f'Python package {pip}', importlib.util.find_spec(mod) is not None, f'pip install {pip}')
whisper = importlib.util.find_spec('faster_whisper') or importlib.util.find_spec('whisper')
row('Whisper (word timings)', whisper is not None, 'pip install faster-whisper')
row('studio/node_modules (npm install done)', os.path.isdir('node_modules'), 'run  npm install  in studio/')
key = os.environ.get('ELEVENLABS_API_KEY') or (os.path.exists('.env') and 'ELEVENLABS_API_KEY=' in open('.env', encoding='utf-8').read())
print(f"{'OK ' if key else 'note'}  ElevenLabs API key" + ('' if key else '   (optional: without it, make the voice on elevenlabs.io and save it as voice.mp3)'))
print('\nReady.' if ok else '\nFix the MISSING lines, then run this again.')
sys.exit(0 if ok else 1)

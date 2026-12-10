"""The frame-by-frame check, part 2: pictures. Makes contact sheets from a render so Claude (and you) can look at
every half second, plus a full-rate strip around every cut. Look for: heads off necks, hands not touching what they
hold, feet off stairs or floors, things popping in or out for one frame, captions over faces, empty frames.

Usage: python tools/contact_sheet.py renders/v1.mp4 [outdir] [--step 0.5]
Needs: ffmpeg, python 3, pillow (pip install pillow)
"""
import os
import subprocess
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat


def frames(video, step, outdir):
    os.makedirs(outdir, exist_ok=True)
    tmp = os.path.join(outdir, '_f')
    os.makedirs(tmp, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', f'fps={1 / step},scale=270:-1', os.path.join(tmp, '%05d.jpg')], check=True)
    return sorted(os.path.join(tmp, f) for f in os.listdir(tmp))


def sheet(paths, out, labels, cols=8):
    if not paths:
        return
    im0 = Image.open(paths[0])
    w, h = im0.size
    rows = (len(paths) + cols - 1) // cols
    S = Image.new('RGB', (cols * (w + 6) + 6, rows * (h + 28) + 6), '#1a1a1a')
    d = ImageDraw.Draw(S)
    try:
        f = ImageFont.truetype('arial.ttf', 16)
    except Exception:
        f = ImageFont.load_default()
    for i, p in enumerate(paths):
        x, y = 6 + (i % cols) * (w + 6), 6 + (i // cols) * (h + 28)
        S.paste(Image.open(p).convert('RGB'), (x, y + 22))
        d.text((x, y + 2), labels[i], fill='white', font=f)
    S.save(out, quality=88)


def main():
    video = sys.argv[1]
    outdir = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else os.path.splitext(video)[0] + '_check'
    step = float(sys.argv[sys.argv.index('--step') + 1]) if '--step' in sys.argv else 0.5
    ps = frames(video, step, outdir)
    tc = lambda t: f'{int(t // 60)}:{t % 60:04.1f}'
    per = 48
    for k in range(0, len(ps), per):
        chunk = ps[k : k + per]
        sheet(chunk, os.path.join(outdir, f'sheet_{k // per + 1:02d}.jpg'), [tc((k + i) * step) for i in range(len(chunk))])
    # cuts: big picture changes between neighbouring full-rate frames
    full = os.path.join(outdir, '_full')
    os.makedirs(full, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', 'scale=180:-1', os.path.join(full, '%05d.jpg')], check=True)
    fs = sorted(os.path.join(full, f) for f in os.listdir(full))
    rate = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', video], capture_output=True, text=True).stdout.strip() or '24/1'
    num, den = (rate.split(',')[0].split('/') + ['1'])[:2]
    fps = float(num) / float(den or 1)
    cuts = []
    prev = None
    for i, p in enumerate(fs):
        im = Image.open(p).convert('L')
        if prev is not None:
            diff = ImageStat.Stat(ImageChops.difference(im, prev)).mean[0]
            if diff > 28:
                cuts.append(i)
        prev = im
    for n, c in enumerate(cuts):
        rng = list(range(max(0, c - 3), min(len(fs), c + 4)))
        sheet([fs[i] for i in rng], os.path.join(outdir, f'cut_{n + 1:02d}.jpg'), [f'f{i} {tc(i / fps)}' for i in rng], cols=7)
    print(f'{outdir}: {len(ps)} frames on {(len(ps) + per - 1) // per} sheets, {len(cuts)} cuts with strips')


if __name__ == '__main__':
    main()

"""Files painted pictures into the engine's library and checks them.

  python tools/library.py add <raw folder>        name files  <group>__<name>__<pose>.png  (e.g. cast__harland__walk.png,
                                                   sets__road__far.png, props__gun__side.png); cut-outs are trimmed to their
                                                   content so the feet sit on the bottom edge
  python tools/library.py sheet [group] [out.jpg]  a contact sheet of everything (or one group: cast, or one entry: cast/farmer)
  python tools/library.py check                    flags cut-outs that are not transparent, plates that are, and tiny files

The library lives in public/library/<group>/<name>/<pose>.webp (WebP, quality 90: keeps transparency, ~7x smaller than PNG). Episodes use it as "lib:<group>/<name>/<pose>".
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(HERE, '..', 'public', 'library')
PLATES = {'far', 'sky', 'mid', 'front', 'room', 'wall', 'floor', 'plate', 'sheet'}


def is_plate(pose):
    return pose.split('-')[0] in PLATES


def trim(im, pad=6):
    a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    box = a.getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1)))


def save(im, base):
    im.save(base + '.webp', 'WEBP', quality=90, method=6)
    if os.path.exists(base + '.png'):
        os.remove(base + '.png')


def transparent_share(im):
    if im.mode != 'RGBA':
        return 0.0
    small = im.getchannel('A').resize((64, 96))
    return sum(1 for v in list(small.getdata()) if v < 16) / (64 * 96)


def add(raw):
    n = 0
    for f in sorted(os.listdir(raw)):
        if not f.lower().endswith('.png') or '__' not in f:
            continue
        parts = f[:-4].split('__')
        if len(parts) != 3:
            print('skip (name it group__name__pose.png):', f)
            continue
        group, name, pose = parts
        im = Image.open(os.path.join(raw, f))
        im.load()
        out_dir = os.path.join(LIB, group, name)
        os.makedirs(out_dir, exist_ok=True)
        if is_plate(pose):
            if pose != 'far' and pose != 'room':
                im = im.convert('RGBA')
            save(im, os.path.join(out_dir, pose))
        else:
            im = im.convert('RGBA')
            if transparent_share(im) < 0.15:
                print('WARNING not transparent, kept as is:', f)
            else:
                im = trim(im)
            save(im, os.path.join(out_dir, pose))
        n += 1
    print('added', n)


def items(group=None):
    """group: None (all), 'cast', or one entry like 'cast/farmer'."""
    out = []
    only = None
    if group and '/' in group:
        group, only = group.split('/', 1)
    for g in sorted(os.listdir(LIB)):
        if not os.path.isdir(os.path.join(LIB, g)) or (group and g != group):
            continue
        for name in sorted(os.listdir(os.path.join(LIB, g))):
            d = os.path.join(LIB, g, name)
            if not os.path.isdir(d) or (only and name != only):
                continue
            for p in sorted(os.listdir(d)):
                if p.endswith('.webp'):
                    out.append((g, name, p[:-5], os.path.join(d, p)))
    return out


def sheet(group=None, out=None):
    its = items(group)
    if not its:
        print('library is empty'); return
    cw, ch, cols = 220, 330, 8
    rows = (len(its) + cols - 1) // cols
    img = Image.new('RGB', (cols * cw, rows * (ch + 26)), '#2A2236')
    d = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype('arial.ttf', 15)
    except OSError:
        font = ImageFont.load_default()
    for i, (g, name, pose, path) in enumerate(its):
        x, y = (i % cols) * cw, (i // cols) * (ch + 26)
        im = Image.open(path).convert('RGBA')
        im.thumbnail((cw - 10, ch - 10))
        bg = Image.new('RGBA', im.size, (120, 112, 130, 255))
        bg.alpha_composite(im)
        img.paste(bg.convert('RGB'), (x + (cw - im.width) // 2, y + (ch - im.height)))
        d.text((x + 6, y + ch + 4), f'{name}/{pose}', fill='#F4CB45', font=font)
    out = out or os.path.join(LIB, f'_sheet_{(group or "all").replace("/", "_")}.jpg')
    img.save(out, quality=85)
    print('sheet', out, len(its), 'pictures')


def check():
    bad = 0
    for g, name, pose, path in items():
        im = Image.open(path)
        share = transparent_share(im.convert('RGBA'))
        if is_plate(pose) and pose in ('far', 'room', 'plate', 'sheet') and share > 0.05:
            print('plate has holes:', g, name, pose); bad += 1
        if not is_plate(pose) and share < 0.15:
            print('cut-out not transparent:', g, name, pose); bad += 1
        if os.path.getsize(path) < 8000:
            print('tiny file:', g, name, pose); bad += 1
    print('check:', 'clean' if not bad else f'{bad} problems')
    return bad


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'sheet'
    if cmd == 'add':
        add(sys.argv[2])
    elif cmd == 'sheet':
        sheet(sys.argv[2] if len(sys.argv) > 2 else None, sys.argv[3] if len(sys.argv) > 3 else None)
    elif cmd == 'check':
        sys.exit(1 if check() else 0)
    else:
        print(__doc__)

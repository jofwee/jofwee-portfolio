"""Makes the smaller copies the site serves to phones and narrow windows.

For every screenshot in public/img/projects/ it writes an 800-pixel-wide copy beside it
(01-home.webp -> 01-home-800.webp), and it shrinks public/img/me.webp to 480x600.
Run it after adding or changing images:

    python scripts/resize_images.py

Needs Pillow (pip install pillow). Safe to re-run: copies are only rewritten when the original is newer.
"""
import os
import sys

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'img')
SMALL = 800  # must match SMALL_WIDTH in src/lib/images.ts


def small_copy(path):
    out = path[:-len('.webp')] + f'-{SMALL}.webp'
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(path):
        return False
    with Image.open(path) as im:
        im = im.convert('RGB')
        if im.width <= SMALL:
            im.save(out, quality=82)
        else:
            h = round(im.height * SMALL / im.width)
            im.resize((SMALL, h), Image.LANCZOS).save(out, quality=82)
    return True


def main():
    made = 0
    for folder, _, files in os.walk(os.path.join(ROOT, 'projects')):
        for f in sorted(files):
            if f.endswith('.webp') and not f.endswith(f'-{SMALL}.webp'):
                made += small_copy(os.path.join(folder, f))

    me = os.path.join(ROOT, 'me.webp')
    if os.path.exists(me):
        with Image.open(me) as im:
            if im.width > 480:
                im.convert('RGB').resize((480, round(im.height * 480 / im.width)), Image.LANCZOS).save(me, quality=84)
                made += 1

    print(f'{made} image(s) written')


if __name__ == '__main__':
    sys.exit(main())

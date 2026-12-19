#!/usr/bin/env python3
"""Shrinks the delivered character art for the game and writes the list the game loads from.

  assets/units/<key>.png          (1024x1024)  -> play/assets/units/<key>.webp      (256x256)
  assets/portraits/<id>_<face>.png (1086x1448) -> play/assets/portraits/<id>_<face>.webp (height 720)
  assets/backgrounds/<name>.png   (1920x1080)  -> play/assets/backgrounds/<name>.webp (width 1280)
  assets/events/<name>.png        (any)        -> play/assets/events/<name>.webp      (width 1280 at most)
  assets/maps/chNN.png            (any)        -> play/assets/maps/chNN.webp          (painted map backgrounds; see below)

Painted maps (design/map-paint-prompts.md) are stretched over the whole chapter map by the game, so their aspect
ratio follows the map (columns x rows). They keep at least 96px per tile when the source has it: the width is capped
at 128px per tile (columns read from design/map-guides/chNN-guide.png, 64px per tile) and at MAP_MAX_W overall.

The source files are only read. An output newer than its source is skipped, so `npm run build` stays fast.
WebP is used when this Pillow supports it, PNG otherwise. src/art-manifest.ts (which files exist, with a
short content hash for cache busting) is rewritten only when it changes.

Usage: python3 tools/optimize_art.py [--force]
"""
import hashlib
import os
import sys

try:
    from PIL import Image, features
except ImportError:  # the committed outputs keep working without Pillow
    print('optimize_art: Pillow not found, skipping (committed play/assets are used as-is)')
    sys.exit(0)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_UNITS = os.path.join(ROOT, 'assets', 'units')
SRC_PORTRAITS = os.path.join(ROOT, 'assets', 'portraits')
OUT_UNITS = os.path.join(ROOT, 'play', 'assets', 'units')
OUT_PORTRAITS = os.path.join(ROOT, 'play', 'assets', 'portraits')
SRC_BG = os.path.join(ROOT, 'assets', 'backgrounds')
SRC_EV = os.path.join(ROOT, 'assets', 'events')
OUT_BG = os.path.join(ROOT, 'play', 'assets', 'backgrounds')
OUT_EV = os.path.join(ROOT, 'play', 'assets', 'events')
WIDE_W = 1280
SRC_MAPS = os.path.join(ROOT, 'assets', 'maps')
OUT_MAPS = os.path.join(ROOT, 'play', 'assets', 'maps')
GUIDES = os.path.join(ROOT, 'design', 'map-guides')
MAP_MAX_W = 2400
MAP_TILE_MAX = 128
GUIDE_TILE = 64
MANIFEST = os.path.join(ROOT, 'src', 'art-manifest.ts')

UNIT_SIZE = 256
PORTRAIT_H = 720
# WebP quality. Portraits are shown at most ~820 CSS px tall (src/index.html --ph) and painted maps are stretched
# over the map, so 80 keeps them clean while saving about 10% (portraits) and 22% (maps) over the earlier 84 / 86.
PORTRAIT_Q = 80
MAP_Q = 80
FACES = ('normal', 'smile', 'angry', 'sad', 'dere')
WEBP = features.check('webp')
EXT = '.webp' if WEBP else '.png'
FORCE = '--force' in sys.argv


def fresh(src, dst):
    return not FORCE and os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src)


def shrink(im, size):
    """Halves the picture step by step, then one last Lanczos pass (keeps thin outlines clean)."""
    im = im.convert('RGBA')
    w, h = size
    while im.width >= w * 2 and im.height >= h * 2:
        im = im.resize((im.width // 2, im.height // 2), Image.Resampling.LANCZOS)
    return im.resize(size, Image.Resampling.LANCZOS)


def save(im, dst, quality, opaque=False):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    tmp = dst + '.tmp'
    if opaque:
        im = im.convert('RGB')
    if WEBP:
        im.save(tmp, 'WEBP', quality=quality, method=6, **({} if opaque else {'alpha_quality': 90}))
    else:
        im = im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE) if quality < 90 else im
        im.save(tmp, 'PNG', optimize=True)
    os.replace(tmp, dst)


def pngs(d):
    return sorted(f for f in os.listdir(d) if f.lower().endswith('.png')) if os.path.isdir(d) else []


def short_hash(path):
    with open(path, 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:8]


def main():
    made = skipped = 0
    units, portraits = {}, {}
    for f in pngs(SRC_UNITS):
        key = f[:-4]
        src, dst = os.path.join(SRC_UNITS, f), os.path.join(OUT_UNITS, key + EXT)
        if fresh(src, dst):
            skipped += 1
        else:
            with Image.open(src) as im:
                save(shrink(im, (UNIT_SIZE, UNIT_SIZE)), dst, 90)
            made += 1
        units[key] = f'assets/units/{key}{EXT}?v={short_hash(dst)}'
    for f in pngs(SRC_PORTRAITS):
        name = f[:-4]
        if '_' not in name:
            continue
        pid, face = name.rsplit('_', 1)
        if face not in FACES:
            continue
        src, dst = os.path.join(SRC_PORTRAITS, f), os.path.join(OUT_PORTRAITS, name + EXT)
        if fresh(src, dst):
            skipped += 1
        else:
            with Image.open(src) as im:
                w = round(im.width * PORTRAIT_H / im.height)
                save(shrink(im, (w, PORTRAIT_H)), dst, PORTRAIT_Q)
            made += 1
        portraits.setdefault(pid, {})[face] = f'assets/portraits/{name}{EXT}?v={short_hash(dst)}'

    wide = {}
    for src_dir, out_dir, kind in ((SRC_BG, OUT_BG, 'backgrounds'), (SRC_EV, OUT_EV, 'events')):
        wide[kind] = {}
        for f in pngs(src_dir):
            key = f[:-4]
            src, dst = os.path.join(src_dir, f), os.path.join(out_dir, key + EXT)
            if fresh(src, dst):
                skipped += 1
            else:
                with Image.open(src) as im:
                    w = min(WIDE_W, im.width)
                    save(shrink(im, (w, round(im.height * w / im.width))), dst, 80, opaque=True)
                made += 1
            wide[kind][key] = f'assets/{kind}/{key}{EXT}?v={short_hash(dst)}'

    maps = {}
    for f in pngs(SRC_MAPS):
        key = f[:-4]
        if not (len(key) == 4 and key.startswith('ch') and key[2:].isdigit()):
            continue
        src, dst = os.path.join(SRC_MAPS, f), os.path.join(OUT_MAPS, key + EXT)
        if fresh(src, dst):
            skipped += 1
        else:
            cap = MAP_MAX_W
            guide = os.path.join(GUIDES, key + '-guide.png')
            if os.path.exists(guide):
                with Image.open(guide) as g:
                    cap = min(cap, g.width // GUIDE_TILE * MAP_TILE_MAX)
            with Image.open(src) as im:
                w = min(cap, im.width)
                save(shrink(im, (w, round(im.height * w / im.width))), dst, MAP_Q, opaque=True)
            made += 1
        maps[key] = f'assets/maps/{key}{EXT}?v={short_hash(dst)}'
    # 地形が変わったマスの絵（assets/maps/terrain-after.png。1536x1024、3枚の帯：左＝第9章の開いた門の道、中央＝第6章の
    # 柵の壊れた跡、右＝第8章の崩れた岩）。切り出しは src/render/mapart.ts の AFTER_SPECS が帯の座標で行うので、縮めずに1枚のまま。
    after = {}
    src = os.path.join(SRC_MAPS, 'terrain-after.png')
    if os.path.exists(src):
        dst = os.path.join(OUT_MAPS, 'terrain-after' + EXT)
        if fresh(src, dst):
            skipped += 1
        else:
            with Image.open(src) as im:
                save(im.convert('RGB'), dst, MAP_Q, opaque=True)
            made += 1
        after['terrain-after'] = f'assets/maps/terrain-after{EXT}?v={short_hash(dst)}'
    # a painted map whose source was removed must not stay listed (the game would keep showing it)
    if os.path.isdir(OUT_MAPS):
        for f in os.listdir(OUT_MAPS):
            if os.path.splitext(f)[0] not in maps and os.path.splitext(f)[0] not in after:
                os.remove(os.path.join(OUT_MAPS, f))

    lines = [
        '// Generated by tools/optimize_art.py (npm run build). Do not edit by hand.',
        '// Paths are relative to play/index.html; ?v= is a content hash so hosts do not serve stale pictures.',
        '/** Map sprites by image key (cast id, boss id or enemy_<faction>_<role>). 256x256, feet near the bottom centre. */',
        'export const UNIT_ART: Record<string, string> = {',
        *[f"  {k}: '{v}'," for k, v in sorted(units.items())],
        '};',
        "export type Face = 'normal' | 'smile' | 'angry' | 'sad' | 'dere';",
        '/** Conversation portraits by character id, then expression. 3:4, background transparent. */',
        'export const PORTRAIT_ART: Record<string, Partial<Record<Face, string>>> = {',
        *[f"  {pid}: {{ " + ', '.join(f"{face}: '{p}'" for face, p in sorted(fs.items(), key=lambda x: FACES.index(x[0]))) + ' },'
          for pid, fs in sorted(portraits.items())],
        '};',
        '/** Conversation backgrounds by name (screenplay 背景：<名前>). 16:9, width 1280. */',
        'export const BG_ART: Record<string, string> = {',
        *[f"  {k}: '{v}'," for k, v in sorted(wide['backgrounds'].items())],
        '};',
        '/** Event pictures by name (screenplay 一枚絵：<名前>). */',
        'export const EVENT_ART: Record<string, string> = {',
        *[f"  {k}: '{v}'," for k, v in sorted(wide['events'].items())],
        '};',
        '/** Painted map backgrounds by chapter (ch01–ch10), stretched over the whole map. Chapters without one are drawn by code. */',
        'export const MAP_ART: Record<string, string> = {',
        *[f"  {k}: '{v}'," for k, v in sorted(maps.items())],
        '};',
        '/** 地形が変わったマスの絵（terrain-after：第9章の門の道・第6章の柵の跡・第8章の崩落の岩の3枚の帯）。src/render/mapart.ts が切り出す。 */',
        f"export const TERRAIN_AFTER_ART: string | null = {repr(after['terrain-after']) if after else 'null'};",
        '',
    ]
    text = '\n'.join(lines)
    old = open(MANIFEST, encoding='utf-8').read() if os.path.exists(MANIFEST) else ''
    if old != text:
        with open(MANIFEST, 'w', encoding='utf-8') as f:
            f.write(text)

    total = sum(os.path.getsize(os.path.join(d, f)) for d in (OUT_UNITS, OUT_PORTRAITS, OUT_BG, OUT_EV, OUT_MAPS) if os.path.isdir(d) for f in os.listdir(d))
    print(f'optimize_art: {made} written, {skipped} up to date, play/assets {total / 1048576:.1f}MB ({EXT[1:]})')


if __name__ == '__main__':
    main()

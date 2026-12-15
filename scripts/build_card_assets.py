#!/usr/bin/env python3
"""Build the digital-card vCard, share image, and print QR codes.

Reuses images/brand/jpw-roundel-512.png. Does not redraw the mark.
Run from the repo root: python3 scripts/build_card_assets.py
"""

import base64
import io
import math
from pathlib import Path

import segno
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ROUNDEL = ROOT / 'images/brand/jpw-roundel-512.png'
FONT = ROOT / 'scripts/fonts/Archivo-VF.ttf'
VCF = ROOT / 'card/jupiter-power-wash.vcf'
OG = ROOT / 'images/brand/jpw-card-og-1200x630.png'
QR_SVG = ROOT / 'assets/qr/jpw-card-qr.svg'
QR_PNG = ROOT / 'assets/qr/jpw-card-qr.png'

CARD_URL = 'https://jupiterpowerwash.com/card'
GREEN = (0x0D, 0x5C, 0x3E)
CREAM = (0xF7, 0xF3, 0xE8)
YELLOW = (0xF2, 0xC9, 0x4C)
PHOTO_PX = 256
PHOTO_MAX = 40 * 1024


def font(size, weight):
    face = ImageFont.truetype(FONT, size)
    face.set_variation_by_axes([weight, 100])
    return face


def photo_png():
    mark = Image.open(ROUNDEL).convert('RGBA').resize((PHOTO_PX, PHOTO_PX), Image.Resampling.LANCZOS)
    plate = Image.new('RGB', (PHOTO_PX, PHOTO_PX), 'white')
    plate.paste(mark, (0, 0), mark)
    best = None
    for colors in (None, 64, 32):
        image = plate if colors is None else plate.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        buf = io.BytesIO()
        image.save(buf, format='PNG', optimize=True)
        data = buf.getvalue()
        if best is None or len(data) < len(best):
            best = data
        if len(data) <= PHOTO_MAX:
            return data
    raise SystemExit(f'contact photo is {len(best)} bytes, over {PHOTO_MAX}')


def fold(line, limit=75):
    raw = line.encode('utf-8')
    if len(raw) <= limit:
        return line
    chunks = [raw[:limit]]
    index = limit
    while index < len(raw):
        take = min(limit - 1, len(raw) - index)
        chunks.append(b' ' + raw[index:index + take])
        index += take
    return b'\r\n'.join(chunks).decode('ascii')


def build_vcard(photo):
    encoded = base64.b64encode(photo).decode('ascii')
    lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:Mackey;Donovan;;;',
        'FN:Donovan Mackey',
        'NICKNAME:Smash',
        'ORG:Jupiter Power Wash',
        'TITLE:Owner',
        'TEL;TYPE=CELL,VOICE:+1-561-532-7120',
        'EMAIL;TYPE=INTERNET,WORK:cleanit@jupiterpowerwash.com',
        'URL:https://jupiterpowerwash.com',
        'ADR;TYPE=WORK:;;;Jupiter;FL;;',
        'PHOTO;ENCODING=b;TYPE=PNG:' + encoded,
        'END:VCARD',
    ]
    text = '\r\n'.join(fold(line) for line in lines) + '\r\n'
    raw = text.encode('ascii')
    for physical in raw.split(b'\r\n'):
        if len(physical) > 75:
            raise SystemExit(f'vCard line is {len(physical)} octets')
    if b'\n' in raw.replace(b'\r\n', b'') or b'\r\r' in raw:
        raise SystemExit('vCard line endings are not CRLF')
    VCF.parent.mkdir(parents=True, exist_ok=True)
    VCF.write_bytes(raw)
    return raw


def draw_tracked(draw, xy, text, face, fill, tracking):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=face, fill=fill)
        x += draw.textlength(ch, font=face) + tracking
    return x


def wrap(draw, text, face, max_w):
    lines, current = [], ''
    for word in text.split():
        trial = word if not current else f'{current} {word}'
        if draw.textlength(trial, font=face) <= max_w:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def build_og():
    width, height = 1200, 630
    canvas = Image.new('RGB', (width, height), GREEN)
    mark = Image.open(ROUNDEL).convert('RGBA').resize((440, 440), Image.Resampling.LANCZOS)
    canvas.paste(mark, (72, (height - 440) // 2), mark)
    draw = ImageDraw.Draw(canvas)
    kicker = font(26, 700)
    name_face = font(62, 800)
    body = font(32, 560)
    place = font(28, 650)
    max_w = 560
    name = wrap(draw, 'Donovan “Smash” Mackey', name_face, max_w)
    services = wrap(draw, 'Power washing and solar panel cleaning.', body, max_w)
    kicker_w = draw.textlength('JUPITER POWER WASH', font=kicker) + 1.6 * (len('JUPITER POWER WASH') - 1)
    name_h = sum(draw.textbbox((0, 0), line, font=name_face)[3] + 2 for line in name)
    service_h = sum(draw.textbbox((0, 0), line, font=body)[3] + 4 for line in services)
    place_h = draw.textbbox((0, 0), 'Jupiter, FL', font=place)[3]
    block = 34 + 22 + name_h + 18 + service_h + 16 + place_h + 22 + 8
    y = (height - block) // 2
    x = 560
    draw_tracked(draw, (x, y), 'JUPITER POWER WASH', kicker, YELLOW, 1.6)
    y += 34 + 22
    for line in name:
        draw.text((x, y), line, font=name_face, fill=CREAM)
        y += draw.textbbox((0, 0), line, font=name_face)[3] + 2
    y += 16
    for line in services:
        draw.text((x, y), line, font=body, fill=CREAM)
        y += draw.textbbox((0, 0), line, font=body)[3] + 4
    y += 12
    draw.text((x, y), 'Jupiter, FL', font=place, fill=CREAM)
    y += place_h + 22
    draw.rounded_rectangle((x, y, x + 84, y + 8), radius=4, fill=YELLOW)
    if kicker_w > max_w or x + max_w > width - 48:
        raise SystemExit('OG text does not fit')
    OG.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OG, format='PNG', optimize=True)
    if canvas.size != (1200, 630):
        raise SystemExit(f'unexpected OG size {canvas.size}')


def contrast(dark, light=(255, 255, 255)):
    def lum(rgb):
        def chan(c):
            c = c / 255
            return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        r, g, b = (chan(c) for c in rgb)
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
    return (lum(light) + 0.05) / (lum(dark) + 0.05)


def build_qr():
    code = segno.make(CARD_URL, error='h')
    if code.error != 'H':
        raise SystemExit(f'QR error correction is {code.error}')
    rows = list(code.matrix_iter(border=4))
    modules = len(rows)
    if any(len(row) != modules for row in rows):
        raise SystemExit('QR matrix is not square')
    # border=4 keeps a 4-module quiet zone on every side.
    if any(rows[y][x] for y in range(4) for x in range(modules)):
        raise SystemExit('top quiet zone is not empty')
    if any(rows[y][x] for y in range(modules - 4, modules) for x in range(modules)):
        raise SystemExit('bottom quiet zone is not empty')
    scale = math.ceil(2400 / modules)
    image = Image.new('RGB', (modules * scale, modules * scale), 'white')
    draw = ImageDraw.Draw(image)
    runs = []
    for y, row in enumerate(rows):
        x = 0
        while x < modules:
            if row[x]:
                end = x + 1
                while end < modules and row[end]:
                    end += 1
                draw.rectangle((x * scale, y * scale, end * scale - 1, (y + 1) * scale - 1), fill=GREEN)
                runs.append(f'M{x} {y}h{end - x}v1h-{end - x}z')
                x = end
            else:
                x += 1
    if image.size[0] < 2400 or image.size[1] < 2400:
        raise SystemExit(f'QR PNG is {image.size}, under 2400')
    quiet = scale * 4
    pixels = image.load()
    for point in ((0, 0), (quiet - 1, quiet - 1), (image.size[0] - quiet, 0), (image.size[0] - 1, image.size[1] - 1)):
        if pixels[point] != (255, 255, 255):
            raise SystemExit(f'quiet zone is not white at {point}: {pixels[point]}')
    finder = pixels[quiet + scale // 2, quiet + scale // 2]
    if finder != GREEN:
        raise SystemExit(f'dark module is {finder}, expected {GREEN}')
    ratio = contrast(GREEN)
    if ratio < 7:
        raise SystemExit(f'QR contrast {ratio:.2f}:1 is too low to scan')
    QR_PNG.parent.mkdir(parents=True, exist_ok=True)
    image.save(QR_PNG, format='PNG', optimize=True)
    # Filled modules (not stroked lines) so a print RIP cannot open hairline gaps.
    svg = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<!-- qr: url={CARD_URL} ecc=H quiet=4 dark=#0D5C3E -->\n'
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {modules} {modules}" '
        f'width="{modules * 8}" height="{modules * 8}" shape-rendering="crispEdges" role="img">\n'
        '<title>Jupiter Power Wash card QR</title>\n'
        f'<rect width="{modules}" height="{modules}" fill="#ffffff"/>\n'
        f'<path fill="#0D5C3E" d="{" ".join(runs)}"/>\n'
        '</svg>\n'
    )
    QR_SVG.write_text(svg, encoding='utf-8')
    print(f'QR version {code.version} {modules} modules scale {scale}px -> {image.size[0]}px contrast {ratio:.1f}:1')


def main():
    photo = photo_png()
    raw = build_vcard(photo)
    build_og()
    build_qr()
    print(f'photo {len(photo)} bytes, vCard {len(raw)} bytes, OG {OG.stat().st_size} bytes')


if __name__ == '__main__':
    main()

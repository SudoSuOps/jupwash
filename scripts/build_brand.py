"""Build the Jupiter Power Wash R2 "Drop" roundel and every derived brand file.

Run from the repo root:  .venv/bin/python scripts/build_brand.py [extra_out_dir]

All lettering is converted to outlines (Archivo, OFL — scripts/fonts/OFL.txt),
so the SVGs render identically everywhere with no fonts installed.
"""
import io
import math
import pathlib
import sys

import cairosvg
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
BRAND = ROOT / "images" / "brand"
FONT_VF = ROOT / "scripts" / "fonts" / "Archivo-VF.ttf"

DEEP = "#0B5D3B"
BRIGHT = "#2BB673"
WHITE = "#FFFFFF"
GREY = "#F3F4F6"
INK = "#14201B"
PALMETTO = "#F2C94C"   # yellow ring (brand kit, 2026-12-06)
CREAM = "#F7F3E8"      # drop + lettering on the green roundel


def _instance(wght, wdth):
    return instancer.instantiateVariableFont(TTFont(FONT_VF), {"wght": wght, "wdth": wdth})


FONT_WIDE = _instance(800, 125)   # roundel lettering + display
FONT_TEXT = _instance(600, 100)   # supporting lines


class Outliner:
    def __init__(self, font):
        self.font = font
        self.gs = font.getGlyphSet()
        self.cmap = font.getBestCmap()
        self.upm = font["head"].unitsPerEm
        self.cap = font["OS/2"].sCapHeight or 0.7 * self.upm

    def glyph(self, ch):
        return self.cmap[ord(ch)]

    def advance(self, ch, size):
        return self.gs[self.glyph(ch)].width * size / self.upm

    def width(self, text, size, tracking=0.0):
        return sum(self.advance(c, size) for c in text) + tracking * size * (len(text) - 1)

    def cap_height(self, size):
        return self.cap * size / self.upm

    def glyph_path(self, ch, size, transform):
        """Path for one glyph. transform maps font-unit space (y up) to output."""
        pen = SVGPathPen(self.gs)
        s = size / self.upm
        a, b, c, d, e, f = transform
        # compose: scale(s, -s) then transform
        t = (a * s, b * s, -c * s, -d * s, e, f)
        self.gs[self.glyph(ch)].draw(TransformPen(pen, t))
        return pen.getCommands()

    def line(self, text, size, x, y, tracking=0.0, anchor="start"):
        """Horizontal text with baseline at y. Returns path data."""
        w = self.width(text, size, tracking)
        if anchor == "middle":
            x -= w / 2
        elif anchor == "end":
            x -= w
        out = []
        for ch in text:
            if ch != " ":
                out.append(self.glyph_path(ch, size, (1, 0, 0, 1, x, y)))
            x += self.advance(ch, size) + tracking * size
        return " ".join(out)

    def arc(self, text, size, cx, cy, r, center_deg, tracking=0.0, bottom=False):
        """Text on a circle. Top arc reads clockwise with letter feet toward the
        centre; bottom arc reads left-to-right with letter tops toward the centre.
        r is the baseline radius. center_deg uses SVG angles (-90 = top, 90 = bottom)."""
        total = self.width(text, size, tracking)
        span = math.degrees(total / r)
        out = []
        if bottom:
            ang = center_deg + span / 2  # start on the left, move toward smaller angles
        else:
            ang = center_deg - span / 2
        for ch in text:
            adv = self.advance(ch, size)
            step = math.degrees((adv + tracking * size) / r)
            mid = ang - math.degrees(adv / 2 / r) if bottom else ang + math.degrees(adv / 2 / r)
            th = math.radians(mid)
            px, py = cx + r * math.cos(th), cy + r * math.sin(th)
            rot = math.radians(mid - 90) if bottom else math.radians(mid + 90)
            ca, sa = math.cos(rot), math.sin(rot)
            # glyph origin is its left baseline point; shift left by adv/2 in glyph space
            ox, oy = px - ca * adv / 2, py - sa * adv / 2
            if ch != " ":
                out.append(self.glyph_path(ch, size, (ca, sa, -sa, ca, ox, oy)))
            ang = ang - step if bottom else ang + step
        return " ".join(out)


WIDE = Outliner(FONT_WIDE)
TEXT = Outliner(FONT_TEXT)


def drop_path(cx, top, bottom, half_w):
    """Teardrop: apex at (cx, top), round bottom of radius half_w ending at y=bottom.
    Each side is a cubic that leaves the apex steeply and meets the bottom circle
    tangentially (no kink)."""
    r = half_w
    ccy = bottom - r
    d = ccy - top
    th = math.asin(r / d)
    # tangent points: radius perpendicular to the apex->T line
    tx = cx + r * math.cos(th)
    ty = ccy - r * math.sin(th)
    lx = 2 * cx - tx
    # control 2 sits on the tangent line (apex->T) so the join is smooth; control 1
    # bulges the side outward a little for a fuller drop.
    c2x = tx - (tx - cx) * 0.38
    c2y = ty - (ty - top) * 0.38
    c1x = cx + (tx - cx) * 0.10
    c1y = top + (ty - top) * 0.30
    return (
        f"M{cx:.2f},{top:.2f} "
        f"C{c1x:.2f},{c1y:.2f} {c2x:.2f},{c2y:.2f} {tx:.2f},{ty:.2f} "
        f"A{r:.2f},{r:.2f} 0 1 1 {lx:.2f},{ty:.2f} "
        f"C{2 * cx - c2x:.2f},{c2y:.2f} {2 * cx - c1x:.2f},{c1y:.2f} {cx:.2f},{top:.2f} Z"
    )


# ---- roundel geometry (512 box) ------------------------------------------
C = 256
R_OUT = 252
R_BAND = 240
R_INNER = 178
RING_W = 5
BAND_MID = (R_BAND + R_INNER) / 2
LET = 44  # letter size


def roundel(variant="full", bottom_text="JUPITER, FL"):
    """variant: full | reversed (white on transparent) | 1c (deep green, white knockouts)"""
    cap = WIDE.cap_height(LET)
    top_r = BAND_MID - cap / 2
    jpw = " ".join(
        [
            f'<path d="{WIDE.arc("J", LET, C, C, top_r, -134)}"/>',
            f'<path d="{WIDE.arc("P", LET, C, C, top_r, -90)}"/>',
            f'<path d="{WIDE.arc("W", LET, C, C, top_r, -46)}"/>',
        ]
    )
    bottom = ""
    if bottom_text:
        bottom = f'<path d="{WIDE.arc(bottom_text, 36, C, C, BAND_MID + WIDE.cap_height(36) / 2, 90, tracking=0.04, bottom=True)}"/>'
    drop = f'<path d="{drop_path(C, 120, 378, 74)}"/>'

    if variant == "full":
        body = (
            f'<circle cx="{C}" cy="{C}" r="{R_OUT}" fill="{DEEP}"/>'
            f'<circle cx="{C}" cy="{C}" r="{R_OUT - 9}" fill="none" stroke="{PALMETTO}" stroke-width="11"/>'
            f'<circle cx="{C}" cy="{C}" r="{R_INNER}" fill="none" stroke="{PALMETTO}" stroke-width="{RING_W}"/>'
            f'<g fill="{CREAM}">{jpw}{bottom}{drop}</g>'
        )
    elif variant == "1c":
        body = (
            f'<circle cx="{C}" cy="{C}" r="{R_OUT}" fill="{DEEP}"/>'
            f'<circle cx="{C}" cy="{C}" r="{(R_OUT + R_BAND) / 2 + 1}" fill="none" stroke="{WHITE}" stroke-width="3"/>'
            f'<circle cx="{C}" cy="{C}" r="{R_INNER}" fill="none" stroke="{WHITE}" stroke-width="{RING_W}"/>'
            f'<g fill="{WHITE}">{jpw}{bottom}{drop}</g>'
        )
    elif variant == "reversed":
        body = (
            f'<circle cx="{C}" cy="{C}" r="{R_OUT - 4}" fill="none" stroke="{WHITE}" stroke-width="8"/>'
            f'<circle cx="{C}" cy="{C}" r="{R_INNER}" fill="none" stroke="{WHITE}" stroke-width="{RING_W}"/>'
            f'<g fill="{WHITE}">{jpw}{bottom}{drop}</g>'
        )
    else:
        raise ValueError(variant)
    return body


def icon_body():
    """Favicon-scale mark: ring + drop only (letters vanish below 64px)."""
    return (
        f'<circle cx="{C}" cy="{C}" r="{R_OUT}" fill="{DEEP}"/>'
        f'<circle cx="{C}" cy="{C}" r="{R_OUT - 16}" fill="none" stroke="{PALMETTO}" stroke-width="24"/>'
        f'<path fill="{CREAM}" d="{drop_path(C, 82, 420, 102)}"/>'
    )


def svg(w, h, body, title):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" width="{w:.0f}" height="{h:.0f}" role="img" aria-label="{title}">'
        f"<title>{title}</title>{body}</svg>\n"
    )


def lockup(text_color=DEEP, sub_color=None, variant="full"):
    """Roundel + JUPITER / POWER WASH wordmark. Height 160."""
    sub_color = sub_color or text_color
    h = 160
    s = h / 512
    mark = f'<g transform="translate(0,0) scale({s:.5f})">{roundel(variant, bottom_text="JUPITER, FL")}</g>'
    x = h + 28
    big, small = 64, 27.5
    w_big = WIDE.width("JUPITER", big, 0.04)
    track_small = (w_big - WIDE.width("POWER WASH", small, 0)) / (small * 9)
    words = (
        f'<path fill="{text_color}" d="{WIDE.line("JUPITER", big, x, 92, 0.04)}"/>'
        f'<path fill="{sub_color}" d="{WIDE.line("POWER WASH", small, x, 134, track_small)}"/>'
    )
    return svg(x + w_big + 4, h, mark + words, "Jupiter Power Wash")


def tee_mockup():
    """White tee with the R2 roundel on the chest + site URL. 1600x1700."""
    W, H = 1600, 1700
    tee = (
        "M560,190 C600,250 700,290 800,290 C900,290 1000,250 1040,190 "
        "L1320,300 L1520,700 L1290,820 L1210,680 L1210,1560 "
        "C1210,1580 1195,1595 1175,1595 L425,1595 C405,1595 390,1580 390,1560 "
        "L390,680 L310,820 L80,700 L280,300 Z"
    )
    collar = "M560,190 C600,250 700,290 800,290 C900,290 1000,250 1040,190 C1010,300 905,345 800,345 C695,345 590,300 560,190 Z"
    mark = f'<g transform="translate(560,430) scale({480 / 512:.5f})">{roundel("full")}</g>'
    url = f'<path fill="{DEEP}" d="{TEXT.line("jupiterpowerwash.com", 34, 800, 990, 0.02, anchor="middle")}"/>'
    body = (
        "<defs>"
        '<filter id="sh" x="-20%" y="-20%" width="140%" height="140%">'
        '<feDropShadow dx="0" dy="24" stdDeviation="28" flood-color="#0B1F16" flood-opacity="0.16"/></filter>'
        '<linearGradient id="fold" x1="0" y1="0" x2="1" y2="0">'
        '<stop offset="0" stop-color="#000" stop-opacity="0.05"/><stop offset="0.12" stop-color="#000" stop-opacity="0"/>'
        '<stop offset="0.88" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.05"/></linearGradient>'
        "</defs>"
        f'<rect width="{W}" height="{H}" fill="{GREY}"/>'
        f'<path d="{tee}" fill="#FCFCFC" stroke="#D9DDE2" stroke-width="4" filter="url(#sh)"/>'
        f'<path d="{tee}" fill="url(#fold)"/>'
        f'<path d="{collar}" fill="#ECEFF2" stroke="#D9DDE2" stroke-width="4"/>'
        f"{mark}{url}"
    )
    return svg(W, H, body, "Jupiter Power Wash crew tee with the JPW roundel")


def og_image():
    W, H = 1200, 630
    mark = f'<g transform="translate(70,105) scale({420 / 512:.5f})">{roundel("full")}</g>'
    x = 560
    body = (
        "<defs><radialGradient id='g' cx='0.25' cy='0.4' r='0.9'>"
        f"<stop offset='0' stop-color='#11734B'/><stop offset='1' stop-color='{DEEP}'/></radialGradient></defs>"
        f'<rect width="{W}" height="{H}" fill="url(#g)"/>'
        f"{mark}"
        f'<path fill="{WHITE}" d="{WIDE.line("TWO PRICES.", 60, x, 210, 0.01)}"/>'
        f'<path fill="{WHITE}" d="{WIDE.line("TEXT A PHOTO.", 60, x, 285, 0.01)}"/>'
        f'<path fill="{PALMETTO}" d="{TEXT.line("Half day $495  ·  Full day $995", 36, x, 372)}"/>'
        f'<path fill="{WHITE}" d="{TEXT.line("Jupiter, FL  ·  561.532.7120", 30, x, 452)}"/>'
        f'<rect x="{x}" y="490" width="96" height="6" rx="3" fill="{PALMETTO}"/>'
    )
    return svg(W, H, body, "Jupiter Power Wash: two prices, text a photo")


def png(svg_text, path, width, height=None, bg=None):
    data = cairosvg.svg2png(bytestring=svg_text.encode(), output_width=width, output_height=height, background_color=bg)
    path.write_bytes(data)
    return path


def main(extra=None):
    BRAND.mkdir(parents=True, exist_ok=True)
    files = {
        "jpw-roundel.svg": svg(512, 512, roundel("full"), "Jupiter Power Wash roundel"),
        "jpw-roundel-1c.svg": svg(512, 512, roundel("1c"), "Jupiter Power Wash roundel, one color"),
        "jpw-roundel-reversed.svg": svg(512, 512, roundel("reversed"), "Jupiter Power Wash roundel, reversed"),
        "jpw-roundel-mark.svg": svg(512, 512, roundel("full", bottom_text=None), "JPW roundel mark"),
        "jpw-lockup-horizontal.svg": lockup(),
        "jpw-lockup-horizontal-reversed.svg": lockup(CREAM, PALMETTO),
        "jpw-tee-mockup.svg": tee_mockup(),
        "favicon.svg": svg(512, 512, icon_body(), "Jupiter Power Wash"),
    }
    for name, text in files.items():
        (BRAND / name).write_text(text)

    for w in (512, 1024, 2048):
        png(files["jpw-roundel.svg"], BRAND / f"jpw-roundel-{w}.png", w)
    icon = files["favicon.svg"]
    for sz, name in [(16, "jpw-favicon-16"), (32, "jpw-favicon-32"), (48, "jpw-favicon-48"),
                     (180, "jpw-apple-touch-icon-180"), (192, "jpw-android-192"), (512, "jpw-android-512")]:
        png(icon, BRAND / f"{name}.png", sz, sz)
    Image.open(BRAND / "jpw-favicon-48.png").save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])

    og = og_image()
    (BRAND / "jpw-og-1200x630.svg").write_text(og)
    buf = io.BytesIO(cairosvg.svg2png(bytestring=og.encode(), output_width=1200, output_height=630))
    Image.open(buf).convert("RGB").save(BRAND / "jpw-og-1200x630.jpg", quality=88, optimize=True)

    tee = files["jpw-tee-mockup.svg"]
    for w in (800, 1600):
        buf = io.BytesIO(cairosvg.svg2png(bytestring=tee.encode(), output_width=w))
        im = Image.open(buf).convert("RGB")
        im.save(BRAND / f"jpw-tee-mockup-{w}w.webp", quality=86)
        im.save(BRAND / f"jpw-tee-mockup-{w}w.jpg", quality=86, optimize=True)

    # Email logo: same path the Worker already links (email/jupwash_logo_600.png), white background.
    lk = files["jpw-lockup-horizontal.svg"]
    buf = io.BytesIO(cairosvg.svg2png(bytestring=lk.encode(), output_width=600, background_color=WHITE))
    Image.open(buf).convert("RGB").save(ROOT / "email" / "jupwash_logo_600.png", optimize=True)

    if extra:
        out = pathlib.Path(extra)
        (out / "svg").mkdir(parents=True, exist_ok=True)
        (out / "png").mkdir(exist_ok=True)
        for name, text in files.items():
            (out / "svg" / name).write_text(text)
        for name in ["jpw-roundel", "jpw-roundel-1c", "jpw-roundel-mark", "jpw-lockup-horizontal"]:
            for w in (512, 1024, 2048):
                png(files[f"{name}.svg"], out / "png" / f"{name}-{w}w.png", w)
        for w in (512, 1024, 2048):
            png(files["jpw-roundel-reversed.svg"], out / "png" / f"jpw-roundel-reversed-{w}w.png", w)
            png(files["jpw-lockup-horizontal-reversed.svg"], out / "png" / f"jpw-lockup-horizontal-reversed-{w}w.png", w)
        png(tee, out / "png" / "jpw-tee-mockup-1600w.png", 1600)
        png(og, out / "png" / "jpw-og-1200x630.png", 1200, 630)
    print("brand files built")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else None)

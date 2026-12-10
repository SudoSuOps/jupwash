"""Print-ready yard signs: 24 x 18 in landscape, 0.125 in bleed, all text outlined.

Run from the repo root:  python3 scripts/build_yard_signs.py OUT_DIR
Writes one PDF (+ PNG proof) per domain: the main site and each town domain,
so every sign's calls are traceable to the domain printed on it.
"""
import pathlib
import sys

import cairosvg

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_brand import DEEP, PALMETTO, WHITE, CREAM, WIDE, TEXT, roundel  # noqa: E402

PT = 72                       # points per inch
TRIM_W, TRIM_H = 24 * PT, 18 * PT
BLEED = 0.125 * PT
W, H = TRIM_W + 2 * BLEED, TRIM_H + 2 * BLEED
PHONE = "561.532.7120"

SIGNS = {
    "jupiterpowerwash": "JupiterPowerWash.com",
    "tequesta": "TequestaPowerWash.com",
    "jupiter-island": "JupiterIslandPowerWash.com",
    "jupiter-inlet-colony": "InletColonyPowerWash.com",
    "juno-beach": "JunoBeachPowerWash.com",
    "palm-beach-gardens": "PalmBeachGardensPowerWash.com",
    "abacoa": "AbacoaPowerWash.com",
    "admirals-cove": "AdmiralsCovePowerWash.com",
}


def fit(outliner, text, size, max_w, tracking=0.0):
    """Shrink size until text fits max_w."""
    while outliner.width(text, size, tracking) > max_w:
        size -= 1
    return size


def sign(domain):
    o = BLEED                 # trim origin
    m = 0.75 * PT             # safe margin inside trim
    inner_w = TRIM_W - 2 * m
    # brand block: roundel + wordmark
    rd = 5.2 * PT
    rx, ry = o + m, o + m
    mark = f'<g transform="translate({rx:.1f},{ry:.1f}) scale({rd / 512:.5f})">{roundel("full")}</g>'
    wx = rx + rd + 0.45 * PT
    ww = o + TRIM_W - m - wx
    big = fit(WIDE, "JUPITER", 200, ww, 0.04)
    w_big = WIDE.width("JUPITER", big, 0.04)
    small = big * 0.43
    track_small = (w_big - WIDE.width("POWER WASH", small, 0)) / (small * 9)
    words = (
        f'<path fill="{WHITE}" d="{WIDE.line("JUPITER", big, wx, ry + rd * 0.56, 0.04)}"/>'
        f'<path fill="{PALMETTO}" d="{WIDE.line("POWER WASH", small, wx, ry + rd * 0.56 + small * 1.45, track_small)}"/>'
    )
    # claim
    cy = ry + rd + 1.9 * PT
    claim_size = fit(WIDE, "ALL-ELECTRIC POWER WASHING", 90, inner_w, 0.02)
    claim = f'<path fill="{CREAM}" d="{WIDE.line("ALL-ELECTRIC POWER WASHING", claim_size, W / 2, cy, 0.02, anchor="middle")}"/>'
    # phone: the hero
    ly = cy + 2.2 * PT
    label = f'<path fill="{WHITE}" d="{WIDE.line("CALL OR TEXT", 58, W / 2, ly, 0.12, anchor="middle")}"/>'
    phone_size = fit(WIDE, PHONE, 330, inner_w, 0.01)
    py = ly + 0.55 * PT + WIDE.cap_height(phone_size)
    phone = label + f'<path fill="{PALMETTO}" d="{WIDE.line(PHONE, phone_size, W / 2, py, 0.01, anchor="middle")}"/>'
    # bottom band (runs into bleed)
    band_h = 2.6 * PT
    band_y = H - BLEED - band_h
    line1 = "TEXT A PHOTO FOR A FAST QUOTE"
    l1 = fit(WIDE, line1, 64, inner_w, 0.03)
    dom = fit(TEXT, domain, 92, inner_w, 0.0)
    band = (
        f'<rect x="0" y="{band_y:.1f}" width="{W:.1f}" height="{band_h + BLEED:.1f}" fill="{PALMETTO}"/>'
        f'<path fill="{DEEP}" d="{WIDE.line(line1, l1, W / 2, band_y + 0.95 * PT, 0.03, anchor="middle")}"/>'
        f'<path fill="{DEEP}" d="{TEXT.line(domain, dom, W / 2, band_y + 2.15 * PT, 0.0, anchor="middle")}"/>'
    )
    body = f'<rect width="{W:.1f}" height="{H:.1f}" fill="{DEEP}"/>{mark}{words}{claim}{phone}{band}'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.2f}pt" height="{H:.2f}pt" viewBox="0 0 {W:.2f} {H:.2f}">'
        f"<title>Jupiter Power Wash yard sign: {domain}</title>{body}</svg>\n"
    )


def main(out):
    out = pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    for slug, domain in SIGNS.items():
        s = sign(domain)
        (out / f"jpw-yard-sign-24x18-{slug}.svg").write_text(s)
        cairosvg.svg2pdf(bytestring=s.encode(), write_to=str(out / f"jpw-yard-sign-24x18-{slug}.pdf"))
        cairosvg.svg2png(bytestring=s.encode(), write_to=str(out / f"jpw-yard-sign-24x18-{slug}-proof.png"), output_width=1200)
        print(slug)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "print/yard-signs")

"""Dev-only: render paper textures + halftone PNGs into assets/textures/.

Agents never run this; the PNGs are committed. Re-run after adding a theme:
    python scripts/dev/render_assets.py
Needs: pip install playwright && playwright install chromium
"""
import base64
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "textures"
W, H = 1920, 1080


def textures(t):
    p = f"#{t['paper']}"
    holes = "".join(
        f"<div style='position:absolute;left:46px;top:{y}px;width:34px;height:34px;border-radius:50%;"
        f"background:#00000014;box-shadow:inset 2px 2px 3px #00000022'></div>"
        for y in (180, 523, 866)
    )
    return {
        "ruled": f"background:{p};background-image:"
        f"linear-gradient(90deg,transparent 158px,#{t['margin']} 158px,#{t['margin']} 161px,transparent 161px),"
        f"repeating-linear-gradient({p} 0 46px,#{t['rule']} 46px 48px)",
        "dotgrid": f"background:{p};background-image:radial-gradient(#{t['dot']} 2.2px,transparent 2.6px);"
        "background-size:40px 40px;background-position:20px 20px",
        "graph": f"background:{p};background-image:"
        f"linear-gradient(#{t['rule']}99 1px,transparent 1px),linear-gradient(90deg,#{t['rule']}99 1px,transparent 1px);"
        "background-size:40px 40px",
    }, holes


ICON_PX = 256  # icons/logos render size; slides show them at <= 2.6in
HT = 480  # halftone tile px; embedded once per slide that uses it, so keep it small


def halftone_svg():
    dots, step = [], 16
    for y in range(0, HT, step):
        for x in range(0, HT, step):
            r = 0.8 + 5.2 * ((x + y) / (2 * HT)) ** 1.6  # grows toward bottom-right
            dots.append(f"<circle cx='{x + (step / 2 if (y // step) % 2 else 0)}' cy='{y}' r='{r:.2f}'/>")
    return f"<svg xmlns='http://www.w3.org/2000/svg' width='{HT}' height='{HT}' fill='#111'>{''.join(dots)}</svg>"


# ------------------------------------------------------------------ stickers
# Ink-only line art (viewBox 256): black strokes, white fills. Color lives in native shapes, never in stickers,
# so user colors (deck.colors) keep working. Hand-written; not copied from any icon set.
INK = "stroke='#111' stroke-width='10' stroke-linecap='round' stroke-linejoin='round'"


def star_points(n, r_out, r_in, cx=128, cy=128, rot=-90):
    import math
    pts = []
    for i in range(2 * n):
        r = r_out if i % 2 == 0 else r_in
        a = math.radians(rot + i * 180 / n)
        pts.append(f"{cx + r * math.cos(a):.1f},{cy + r * math.sin(a):.1f}")
    return " ".join(pts)


FACE = "<circle cx='128' cy='132' r='96' fill='#fff'/>"
STICKERS = {
    "pin": "<path d='M106 118 L96 170 H160 L150 118 Z' fill='#fff'/><circle cx='128' cy='80' r='46' fill='#fff'/>"
           "<path d='M110 66 a22 22 0 0 1 22 -12' fill='none'/><path d='M128 170 V238' fill='none'/>",
    "arrow-curve": "<path d='M40 206 C60 100 140 62 204 96' fill='none' stroke-width='14'/><path d='M168 66 L210 98 L176 138' fill='none' stroke-width='14'/>",
    "arrow-straight": "<path d='M36 128 H206' fill='none' stroke-width='14'/><path d='M160 84 L210 128 L160 172' fill='none' stroke-width='14'/>",
    "speed-lines": "".join(f"<path d='M{x} {y} H226' fill='none' stroke-width='{w}'/>" for x, y, w in
                           [(70, 52, 8), (30, 88, 12), (96, 120, 8), (44, 152, 14), (84, 186, 8), (120, 214, 10)]),
    "burst": f"<polygon points='{star_points(12, 118, 70)}' fill='#fff'/>",
    "exclaim": "<path d='M104 30 H152 L142 168 H114 Z' fill='#111'/><circle cx='128' cy='212' r='20' fill='#111'/>",
    "question": "<path d='M78 92 C78 30 182 30 182 90 C182 130 128 128 128 172' fill='none' stroke-width='26'/><circle cx='128' cy='218' r='18' fill='#111'/>",
    "lightbulb": "<path d='M128 30 C80 30 56 66 62 104 C66 132 94 146 98 176 H158 C162 146 190 132 194 104 C200 66 176 30 128 30 Z' fill='#fff'/>"
                 "<path d='M102 200 H154 M108 224 H148' fill='none'/><path d='M128 176 V128 L112 108 M128 128 L144 108' fill='none' stroke-width='7'/>",
    "check": "<circle cx='128' cy='128' r='100' fill='#fff'/><path d='M80 132 L116 168 L182 92' fill='none' stroke-width='18'/>",
    "cross": "<circle cx='128' cy='128' r='100' fill='#fff'/><path d='M88 88 L168 168 M168 88 L88 168' fill='none' stroke-width='18'/>",
    "sweat-drop": "<path d='M128 26 C150 86 192 120 192 164 A64 64 0 0 1 64 164 C64 120 106 86 128 26 Z' fill='#fff'/><path d='M96 168 a32 32 0 0 0 22 30' fill='none' stroke-width='8'/>",
    "star": f"<polygon points='{star_points(5, 112, 48, cy=136)}' fill='#fff'/>",
    "heart": "<path d='M128 216 C40 156 30 104 60 72 C88 44 120 60 128 86 C136 60 168 44 196 72 C226 104 216 156 128 216 Z' fill='#fff'/>",
    "sparkle": f"<polygon points='{star_points(4, 110, 26)}' fill='#fff'/><polygon points='{star_points(4, 34, 9, cx=206, cy=58)}' fill='#fff' stroke-width='7'/>",
    "face-happy": FACE + "<path d='M86 112 q14 -18 28 0 M142 112 q14 -18 28 0' fill='none'/><path d='M84 150 q44 50 88 0 Z' fill='#111'/>",
    "face-shocked": FACE + "<circle cx='98' cy='114' r='12' fill='#111'/><circle cx='158' cy='114' r='12' fill='#111'/><ellipse cx='128' cy='174' rx='18' ry='24' fill='#111'/>"
                    "<path d='M210 40 C216 58 228 66 228 80 A18 18 0 0 1 192 80 C192 66 204 58 210 40 Z' fill='#fff' stroke-width='7'/>",
    "face-thinking": FACE + "<circle cx='98' cy='118' r='10' fill='#111'/><circle cx='158' cy='110' r='10' fill='#111'/><path d='M100 172 L156 162' fill='none'/>"
                     "<circle cx='196' cy='40' r='9' fill='#111' stroke='none'/><circle cx='222' cy='40' r='9' fill='#111' stroke='none'/><circle cx='170' cy='40' r='9' fill='#111' stroke='none'/>",
    "face-cool": FACE + "<path d='M62 104 H194 V118 C194 146 160 148 150 124 H106 C96 148 62 146 62 118 Z' fill='#111'/><path d='M100 172 Q140 186 164 160' fill='none'/>",
}


def sticker_svg(body, px):
    return f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256' width='{px}' height='{px}'><g {INK}>{body}</g></svg>"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={"width": W, "height": H})
        for style_file in sorted((ROOT / "styles").glob("*.json")):
            for name, theme in json.loads(style_file.read_text(encoding="utf-8")).get("themes", {}).items():
                if "rule" not in theme:
                    continue
                tex, holes = textures(theme)
                for kind, css in tex.items():
                    extra = holes if kind == "ruled" else ""
                    pg.set_content(f"<body style='margin:0'><div style='position:relative;width:{W}px;height:{H}px;{css}'>{extra}</div></body>")
                    path = OUT / f"{name}-{kind}.png"
                    pg.screenshot(path=str(path))
                    print(path.relative_to(ROOT), path.stat().st_size // 1024, "KB")
        pg.set_viewport_size({"width": HT, "height": HT})
        pg.set_content(f"<body style='margin:0;background:transparent'>{halftone_svg()}</body>")
        path = OUT / "halftone.png"
        pg.screenshot(path=str(path), omit_background=True)
        print(path.relative_to(ROOT), path.stat().st_size // 1024, "KB")

        sdir = ROOT / "assets" / "stickers"
        (sdir / "src").mkdir(parents=True, exist_ok=True)
        px = 320
        pg.set_viewport_size({"width": px, "height": px})
        for name, body in STICKERS.items():
            (sdir / "src" / f"{name}.svg").write_text(sticker_svg(body, 256), encoding="utf-8")
            pg.set_content(f"<body style='margin:0;background:transparent'>{sticker_svg(body, px)}</body>")
            pg.screenshot(path=str(sdir / f"{name}.png"), omit_background=True)
        print(f"assets/stickers: {len(STICKERS)} PNG, {sum(p.stat().st_size for p in sdir.glob('*.png')) // 1024} KB total")

        # icons/logos: downloaded SVGs (fetch_icons.js) loaded as <img> so nothing inside them runs
        for sub in ("icons/src/color", "icons/src/line", "logos/src"):
            src = ROOT / "assets" / sub
            out = src.parent.parent / sub.split("/")[-1] if sub.startswith("icons") else src.parent
            out.mkdir(parents=True, exist_ok=True)
            pg.set_viewport_size({"width": ICON_PX, "height": ICON_PX})
            for f in sorted(src.glob("*.svg")):
                uri = "data:image/svg+xml;base64," + base64.b64encode(f.read_bytes()).decode()
                pg.set_content(f"<body style='margin:0;background:transparent'><img src='{uri}' style='width:{ICON_PX}px;height:{ICON_PX}px;object-fit:contain;display:block'></body>")
                pg.wait_for_function("document.images[0].complete")
                pg.screenshot(path=str(out / f"{f.stem}.png"), omit_background=True)
            print(f"assets/{out.relative_to(ROOT / 'assets').as_posix()}: {len(list(out.glob('*.png')))} PNG, {sum(p.stat().st_size for p in out.glob('*.png')) // 1024} KB")
        b.close()


if __name__ == "__main__":
    main()

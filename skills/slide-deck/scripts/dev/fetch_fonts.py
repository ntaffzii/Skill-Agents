#!/usr/bin/env python3
"""Maintainer script: download the bundled fonts from Google Fonts and write assets/fonts/index.json.

Fixed-weight Regular + Bold files only (PowerPoint handles variable fonts poorly), plus each family's OFL.txt.
Needs: pip install fonttools. Run from anywhere: python scripts/dev/fetch_fonts.py
"""
import io
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

from fontTools.ttLib import TTFont

OUT = Path(__file__).resolve().parents[2] / "assets" / "fonts"
# family -> what it is good for (shown by `build.js --list fonts`)
FAMILIES = {
    "Kanit": "modern, bold headings; pitch, sales, projects",
    "Mitr": "modern, rounded, friendly",
    "Noto Sans Thai": "neutral, very readable body text",
    "Prompt": "modern, clean headings",
    "Anuphan": "modern, light and neutral",
    "IBM Plex Sans Thai": "neutral, technical body text",
    "Chakra Petch": "tech, square corners",
    "Bai Jamjuree": "tech, clean; data and IT",
    "Itim": "cute handwriting; cartoons",
    "Sriracha": "handwriting headings",
    "Mali": "childlike handwriting",
    "Sarabun": "official documents, academic",
    "Noto Serif Thai": "formal serif, looped",
    "Poppins": "English only; modern headings",
    "Space Grotesk": "English only; tech headings",
    "IBM Plex Sans": "English only; neutral body text",
    "Patrick Hand": "English only; handwriting",
}
MARKS = re.compile("[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]")
TH = "การนำเสนอผลงานวิจัยและระบบจัดการข้อมูลของนักศึกษาเพื่อช่วยให้ทำงานได้เร็วขึ้นและลดความผิดพลาดในทุกขั้นตอน"
# lower-case sentence: matches the widths measured in a browser for the styles within 8%
LAT = "Editable slides that fit the title and the list of steps in it"


def get(url: str) -> bytes:
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


def width(font: TTFont, text: str) -> float | None:
    """Average advance per letter in em; marks and spaces are counted separately by build.js."""
    cmap, hmtx, upm = font.getBestCmap(), font["hmtx"], font["head"].unitsPerEm
    chars = [c for c in text if c != " " and not MARKS.match(c)]
    if any(ord(c) not in cmap for c in chars):
        return None
    return round(sum(hmtx[cmap[ord(c)]][0] for c in chars) / len(chars) / upm, 3)


def main() -> None:
    index = {}
    for family, use in FAMILIES.items():
        raw = get("https://fonts.google.com/download/list?family=" + urllib.parse.quote(family)).decode("utf-8")
        manifest = json.loads(raw[raw.index("{"):])["manifest"]
        name = family.replace(" ", "")
        refs = {Path(r["filename"]).name: r["url"] for r in manifest["fileRefs"]}
        files = [f for f in (f"{name}-Regular.ttf", f"{name}-Bold.ttf") if f in refs]
        folder = OUT / name
        folder.mkdir(parents=True, exist_ok=True)
        for f in files:
            (folder / f).write_bytes(get(refs[f]))
        licence = next(x["contents"] for x in manifest["files"] if x["filename"] == "OFL.txt")
        (folder / "OFL.txt").write_text(licence, encoding="utf-8", newline="\n")
        font = TTFont(io.BytesIO((folder / files[0]).read_bytes()))
        index[family] = {"use": use, "files": files, "th": width(font, TH), "lat": width(font, LAT)}
        print(family, index[family], sum((folder / f).stat().st_size for f in files) // 1024, "KB", font["name"].getDebugName(1))
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()

"""Regenerate the shipped faces and browser-independent advances from Fontsource."""
import json
import re
import shutil
from pathlib import Path
from string import digits, punctuation

from fontTools import subset
from fontTools.ttLib import TTFont

out = Path("fonts")
out.mkdir(exist_ok=True)
Path("src").mkdir(exist_ok=True)
faces = [
    ("archivo-narrow", 700),
    # Arimo and Tinos match the widths of Helvetica or Arial and of Times.
    ("arimo", 600, "Arimo Medium"),
    ("arimo", 700),
    ("barlow", 600),
    ("barlow-condensed", 600),
    ("cabin", 400),
    ("cinzel", 600),
    ("dinish", 600),
    ("gothic-a1", 700),
    ("libre-baskerville", 700),
    ("overpass", 600),
    ("roboto-slab", 600),
    ("stardos-stencil", 400),
    ("tinos", 400),
    ("tinos", 700, "Tinos Bold"),
]

# Rows 16–40 of KS X 1001, not the first 2350 codepoints in Unicode order.
hangul = "".join(bytes([a, b]).decode("euc_kr")
                 for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF))
rows = []
metrics = {}
for slug, weight, *own_name in faces:
    root = Path("node_modules/@fontsource") / slug
    version = json.loads((root / "package.json").read_text())["version"]
    metadata = json.loads((root / "metadata.json").read_text())
    family = own_name[0] if own_name else metadata["family"]
    license_file = root / "LICENSE"
    notice = license_file.read_text().split("This Font Software is licensed")[0]
    license_id = metadata["license"]["type"]
    license_name, suffix = {"OFL-1.1": ("OFL 1.1", "OFL"), "Apache-2.0": ("Apache 2.0", "Apache")}[license_id]
    license_path = out / f"{slug}-{suffix}.txt"
    shutil.copyfile(license_file, license_path)
    korean = slug == "gothic-a1"
    parts = ["korean"] if korean else ["latin", "latin-ext"]
    if slug in ("stardos-stencil", "dinish", "arimo") or own_name:
        parts = ["latin"]
    if slug == "overpass":
        parts += ["cyrillic", "cyrillic-ext"]
    for part in parts:
        src = root / "files" / f"{slug}-{part}-{weight}-normal.woff2"
        font = TTFont(src, recalcTimestamp=False)
        records = "\n".join(n.toUnicode() for n in font["name"].names)
        reserved = bool(re.search(r"reserved font name|\bRFN\b", notice + records, re.I))
        if reserved and korean:
            raise ValueError(f"Review reserved names and rename before subsetting: {src}")
        dest = out / src.name
        if korean:
            chars = hangul + digits + punctuation + " "
            options = subset.Options()
            options.hinting = False
            cutter = subset.Subsetter(options)
            cutter.populate(text=chars)
            cutter.subset(font)
            assert set(font.getBestCmap()) == set(map(ord, chars))
            font.save(dest)
        else:
            shutil.copyfile(src, dest)
        cmap = font.getBestCmap()
        units = font["head"].unitsPerEm
        advances = {chr(c): font["hmtx"][g][0] for c, g in sorted(cmap.items())}
        if korean:
            assert {advances.pop(c) for c in hangul} == {1020}
        metrics[dest.name] = [family, weight, units, "".join(advances), list(advances.values())]
        revision = font["name"].getDebugName(5).split(";")[0]
        source = f"[@fontsource/{slug} {version}](https://www.npmjs.com/package/@fontsource/{slug}/v/{version})"
        change = "KS X 1001 syllables, ASCII digits, space and punctuation; unhinted" if korean else f"{part}, unchanged"
        rfn = "Stardos" if reserved and slug == "stardos-stencil" else "See license" if reserved else "None"
        rows.append(f"| {metadata['family']} {weight} | {revision} | {source} | [{license_name}]({license_path}) | {rfn} | {change} | {dest.stat().st_size:,} |")

# Combining marks and the phonetic letters of the Salish and Wakashan orthographies need the whole
# font: the web subsets leave out most of the letters and the anchors that seat their accents.
slug, weight = "noto-sans", 600
root = Path("node_modules/@expo-google-fonts") / slug
version = json.loads((root / "package.json").read_text())["version"]
font = TTFont(root / "600SemiBold/NotoSans_600SemiBold.ttf", recalcTimestamp=False)
notice = (root / "LICENSE_FONT").read_text()
assert "SIL Open Font License, Version 1.1" in notice and not re.search(
    r"with reserved font name|\bRFN\b", notice.split("This Font Software is licensed")[0], re.I)
(out / f"{slug}-OFL.txt").write_text(notice)
options = subset.Options()
options.hinting = False
options.flavor = "woff2"
options.layout_features = ["ccmp", "mark", "mkmk", "locl"]
cutter = subset.Subsetter(options)
ranges = [(0x20, 0x7E), (0xA0, 0x24F), (0x250, 0x2FF), (0x300, 0x36F), (0x1D2C, 0x1DBF), (0x1E00, 0x1EFF), (0x2010, 0x2027)]
extra = "ⱡȺⱥƛθχ√"
cutter.populate(unicodes=[c for a, b in ranges for c in range(a, b + 1)] + list(map(ord, extra)))
cutter.subset(font)
dest = out / f"{slug}-coast-{weight}-normal.woff2"
font.flavor = "woff2"
font.save(dest)
cmap = font.getBestCmap()
advances = {chr(c): font["hmtx"][g][0] for c, g in sorted(cmap.items())}
metrics[dest.name] = ["Noto Sans", weight, font["head"].unitsPerEm, "".join(advances), list(advances.values())]
revision = font["name"].getDebugName(5).split(";")[0]
source = f"[@expo-google-fonts/{slug} {version}](https://www.npmjs.com/package/@expo-google-fonts/{slug}/v/{version})"
rows.append(f"| Noto Sans {weight} | {revision} | {source} | [OFL 1.1]({out / f'{slug}-OFL.txt'}) | None | Latin, phonetic letters and combining marks; unhinted | {dest.stat().st_size:,} |")

transit = out / "DaikonicTransitSans-VF.woff2"
source = "https://github.com/daikonic-org/transit-typeface/tree/e6b207f7d5293cecdfa1f0994ee2da0b1b779454/releases/1.5.12/sans/WOFF2"
rows.append(f"| Daikonic Transit Sans 250–600 | Release 1.5.12 | [Daikonic]({source}) | [OFL 1.1](fonts/DaikonicTransitSans-OFL.txt), [NOTICE](fonts/DaikonicTransitSans-NOTICE.txt) | Railway | upright variable, unchanged | {transit.stat().st_size:,} |")
song = out / "MetroSongTC-Medium.woff2"
source = "https://github.com/hekuo5310/MetroSong/blob/557149fe6073bdefd5ac8997a66ca115c5635016/fonts/MetroSongTC-Medium.ttf"
rows.append(f"| MetroSong TC 600 | 2.003-H1 | [MetroSong]({source}) | [OFL 1.1](fonts/MetroSong-OFL.txt) | None | WOFF2 compression only | {song.stat().st_size:,} |")

Path("FONTS.md").write_text("""# Fonts

Generated by `npm run fonts`. Sizes are WOFF2 bytes. Reserved names were checked in
both the copyright notice above the license and the font's name records.

| Family / weight | Version | Source | License | Reserved font name | Changes | Size |
| --- | --- | --- | --- | --- | --- | ---: |
""" + "\n".join(rows) + "\n")

def js(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))

Path("src/advances.ts").write_text(
    "// Generated by scripts/fonts.py. Family, weight, units per em, characters, advances.\n"
    "export const metrics: Record<string, [string, number, number, string, number[]]> = {\n"
    + "".join(f"  {js(file)}: {js(row)},\n" for file, row in metrics.items())
    + "}\n" + f"export const syllables = {js(hangul)}\n")

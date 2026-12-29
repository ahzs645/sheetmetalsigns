# British Columbia

`britishColumbia` is a catalogue of the province's name signs. Each design says what it was drawn from, what is
estimated, and where the evidence is. What is documented but not drawn is listed too, as `gaps`.

```js
import { britishColumbia, sectionsFor, toSVG } from 'sheetmetalsigns'

for (const { label, formats, gaps } of sectionsFor(britishColumbia, { query: 'arrow' })) {
  for (const { id, examples } of formats) console.log(label, id, toSVG(id, examples[0]))
}
```

The records use PlateForge's vocabulary (region, family, period, format, gap), so an app showing licence plates and
street signs can list both the same way. `fields` names the editable parts of each sign, `examples` fills them.

`sheetmetalsigns/bc` has the same catalogue and functions with British Columbia's designs alone, for a page that
shows no other place: 93 KB compressed, against 129 KB for every city.

Stop, warning, construction and other traffic signs are in [their own catalogue](british-columbia-road-signs.md).

## Adding a sign

Flat signs are data. `src/kit.ts` holds one renderer; `src/bc.ts` and `src/bcTowns.ts` hold the designs:

```ts
const richmond: Recipe = {
  height: 150, pad: 40, field: '#0f8a70', ink: '#f8f9f5', face: 'guide-wide', types: 'short',
  plate: { color: '#f8f9f5', inset: 7, radius: 15 },
  rows: [{ align: 'spread', cells: [{ text: 'street', cap: 100, y: 125, caps: true },
    [{ text: 'type', cap: 41, y: 68 }, { text: 'block', cap: 41, y: 126 }]] }],
}
```

Lengths are millimetres from the top left. A nested list is a stack, `track` spaces letters and `stretch` widens or
narrows them. Add the design to `src/names.ts` and the catalogue; the maker and the tests pick it up from there.

## Lettering

- **Guide** (`src/guide.ts`, `scripts/guide.py`): the ministry and several cities use Clearview, a licensed typeface that
  is not bundled. This is our own drawing, placed from measurements of the ministry's artwork, in four widths. The
  letters `ABCDEHMPRW acdefghilmnoprstvxy` were measured. The other letters and the figures follow them and are guesses.
- **Highway Gothic** (`src/highway.ts`, `scripts/highway.py`): Series B to F from the public-domain US chart.
- **Arimo, Tinos, Overpass, Noto Sans**: stand-ins for Helvetica, Times and others. Noto Sans has the letters and marks of
  the Salish and Nuučaan̓uɫ names, which are drawn exactly as typed. Recipes keep those lines out of capitals.

## Overlap analysis

`npm run overlay` straightens each reference, lays the drawing over it and measures the match. Pictures belong to their
publishers and are not in the repository; `references/bc.json` says where each one comes from. Put them in
`.cache/references/`. Every run writes `.pictures/overlay/<id>.png`: reference, drawing, and the difference (shared ink
dark, theirs alone red, ours alone blue).

- **Overlap** is shared ink over all ink, with nothing moved. A letter 3 mm out of place costs a lot.
- **Letters** scores each letter after moving it, never resizing it, onto its counterpart. That is the likeness of the shapes.

Both are in the catalogue too, as each design's `match`.

| Design | Compared with | Overlap | Letters | Worst letter | Note |
| --- | --- | --- | --- | --- | --- |
| `bc-ministry` | artwork | 0.31 | 0.82 | 0.75 | The artwork uses an earlier, narrower lower case than the published Highway Gothic. |
| `bc-ministry-overhead` | artwork | 0.79 | 0.89 | 0.86 |  |
| `bc-ministry-directions` | artwork | 0.82 | 0.87 | 0.72 |  |
| `bc-ministry-ahead` | artwork | 0.83 | 0.89 | 0.85 |  |
| `bc-ministry-ahead-directions` | artwork | 0.75 | 0.88 | 0.70 |  |
| `bc-structure` | artwork | 0.83 | 0.94 | 0.92 |  |
| `bc-river` | artwork | 0.72 | 0.93 | 0.91 |  |
| `kelowna` | artwork | 0.57 | 0.89 | 0.77 |  |
| `kelowna-oversize` | artwork | 0.73 | 0.88 | 0.75 |  |
| `kelowna-advance` | artwork | 0.75 | 0.88 | 0.60 |  |
| `kelowna-overhead` | artwork | 0.72 | 0.79 | 0.63 |  |
| `view-royal` | artwork | 0.54 | 0.76 | 0.62 | Artwork stands in a substituted font: judge the layout only. |
| `view-royal-private` | artwork | 0.61 | 0.76 | 0.48 | As above. |
| `surrey` | artwork | 0.54 | 0.80 | 0.72 | The figure’s serif is not Tinos. |
| `ubc-okanagan` | artwork | 0.46 | 0.81 | 0.64 |  |
| `vancouver` | photograph | 0.39 | 0.80 | 0.19 | Dark photograph; a strap crosses two letters. |
| `vancouver-capitals` | photograph | 0.49 | 0.78 | 0.74 |  |
| `kamloops` | photograph | 0.33 | 0.71 | 0.61 |  |
| `richmond-bc` | photograph | 0.59 | 0.75 | 0.61 |  |
| `north-vancouver-district` | photograph | 0.49 | 0.81 | 0.76 |  |
| `victoria` | photograph | 0.51 | 0.70 | 0.35 | Second line has a heavier face on the sign. |
| `ubc-vancouver` | photograph | 0.39 | 0.77 | 0.56 | Second line is a serif on the sign. |

Photographs score lower because the light, the angle and the print all count against the drawing. A photograph also
hides how long a sign is. Where every line of lettering fitted only when squeezed by the same amount, the squeeze was taken
as the angle of the picture and `aspect` in the reference undoes it. For UBC Vancouver that gives 2.8 : 1, the shape
of UBC Okanagan's flat artwork. West Vancouver, Oak Bay, Chilliwack, Prince George, Ucluelet, downtown Victoria and the
Vancouver pair were read from angled photographs and have not been overlaid. Nanaimo and the 1955 signs follow printed
sizes, with no picture to compare.

These are pictures for scenes and comparison, not fabrication drawings. Colours are samples from artwork and photographs.

## Names that belong to nations

Copy a name whole from the nation's or the publisher's own text. Do not re-spell, shorten or capitalise it, and ask before
making a physical sign. The crests and artworks on the campus signs are left out for the same reason.

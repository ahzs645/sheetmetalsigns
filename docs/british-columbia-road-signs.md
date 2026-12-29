# British Columbia road signs

`sheetmetalsigns/roads` redraws the ministry's [Catalogue of Standard Traffic Signs](https://www2.gov.bc.ca/assets/gov/driving-and-transportation/transportation-infrastructure/engineering-standards-and-guidelines/traffic-engineering-and-safety/traffic-engineering/traffic-signs-and-pavement-markings/standard-traffic-signs/catalogue_introduction.pdf):
1,295 drawings of 1,177 catalogue numbers, in thirteen sections. Another 541 numbers are listed as not drawn, with the reason.

```js
import { findRoadSign, roadFields, roadSections, roadSignSVG } from 'sheetmetalsigns/roads'

const sign = findRoadSign('C-022')
roadFields(sign)                        // [{ key: 'number', example: '60' }]
roadSignSVG(sign, { number: '80' })

for (const { label, signs, gaps } of roadSections) console.log(label, signs.length, gaps)
```

It is a separate entry because the data is about a megabyte, 290 KB compressed. In the maker, open `roads.html`: search by
number, title or wording, fill in the fields and download SVG or PNG. `roads.html#R-001-u` opens one sign and
`?section=warning` one section.

**These are pictures, not fabrication drawings.** Do not make a sign for a road from them.

## What was measured and what was not

The Province does not allow its material to be reproduced without written permission, so its pictures are not in this
repository and its pictograms were not traced.

- **Measured from the catalogue:** sizes, borders, colours, wording, where each line stands, and plain geometry such as arrows,
  lane lines, circles, triangles, chevrons and checkers.
- **Pictograms:** 51 come from the US Federal Highway Administration's Standard Highway Signs, which are in the public domain.
  13 were drawn for this library: the bicycle rider, log truck, bus, car from above, charger, Wi-Fi waves, camera, snowy peak, cup,
  knife, tent, ferry and light aircraft. They stand in for the ministry's, so the 270 or so signs that carry one differ from the
  originals: the walking figure is the US one, a truck may have another cab. `roadSymbols(sign)` names each and its source.
- **Lettering:** Highway Gothic from the public-domain US chart, or our own Guide alphabet where the ministry uses Clearview,
  a licensed typeface. Each line takes the nearest of ten faces, widened or narrowed to the measured length. The ministry's
  strokes are often a little heavier.
- **Fields:** letters the catalogue shows hollow, for a speed, a distance or a name to be filled in, are drawn solid and can be
  replaced. Other wording is centred where the example stood and is not checked for fit.

The designs themselves remain the Province's. The MIT licence covers this drawing of them, not the right to use them.

## Overlap analysis

`npm run overlay:roads` fetches the catalogue into `.cache/roads/`, lays every drawing over its picture and measures the ink they
share. It needs `pdftoppm` from poppler. `references/roads.json` says where each picture stands. Add section names or numbers to
measure only those, and `--sheet` to save each pair side by side in `.pictures/roads/`.

Overlap is shared ink of the same colour over all the ink on either side, with nothing moved. 1 is identical.

| Section | Signs | Lowest tenth | Median | Highest tenth |
| --- | --- | --- | --- | --- |
| Regulatory | 267 | 0.58 | 0.73 | 0.90 |
| Warning | 179 | 0.57 | 0.81 | 0.94 |
| Construction | 226 | 0.67 | 0.92 | 0.96 |
| Guide | 97 | 0.50 | 0.73 | 0.88 |
| Information | 192 | 0.52 | 0.73 | 0.86 |
| Service and attraction | 120 | 0.44 | 0.59 | 0.77 |
| Parking and stopping | 46 | 0.69 | 0.77 | 0.85 |
| Pedestrian and school | 49 | 0.54 | 0.73 | 0.83 |
| Bicycle | 69 | 0.51 | 0.68 | 0.87 |
| Roundabout | 11 | 0.63 | 0.92 | 0.94 |
| Commercial vehicle | 6 | 0.83 | 0.86 | 0.92 |
| Circle routes | 21 | 0.33 | 0.42 | 0.50 |
| Wine routes | 12 | 0.44 | 0.50 | 0.68 |
| All | 1295 | 0.52 | 0.74 | 0.94 |

Reading the low scores:

- A tab is mostly thin lettering, so slightly lighter strokes or a letter a few millimetres off cost a lot. Circle routes, small
  pictures with bold lettering, score 0.42 though they read the same.
- The catalogue's pictures have a hairline round them that is not part of the sign. It is left out here and counts as a miss.
- A hollow field counts as a miss where it is drawn solid, as on every distance tab.
- A stand-in pictogram shares little ink with the one it replaces: most of the service signs.

Signs of arrows and geometry often pass 0.95. The drawings were also compared with their pictures by eye, on contact sheets, and the
wording read through, so a small slip may remain. The score of each is `overlap` on the sign.

## Not drawn

| Reason | Numbers |
| --- | --- |
| Uses a ministry pictogram with no free counterpart | 380 |
| Shows a business name or a one-off order as its example | 85 |
| Lettering could not be read or matched well enough | 71 |
| Drawing did not match closely enough | 4 |
| Carries a protected logo | 1 |

The maker lists them under each section, and `gaps` has them as data. With the ministry's permission its own pictograms could
fill the largest group.

## Correcting a sign

The files in `src/roads/` are the source. They were measured once by scripts that are not kept, then corrected by hand.
Edit a sign there and run `npm run overlay:roads -- --sheet <number>` to see it beside the original:

```ts
{ id: 'C-024', layers: [[0, 37.8, 'orange'], [12.4, 29.4, 'black'], [27.6, 14.2, 'orange']],  // [inset, corner radius, colour]
  items: [
    { t: '88', f: 'gothic-em', cap: 206, x: 94.3, y: 413.7, k: 'black', v: 'number' },     // wording; v makes it a field
    { t: 'km', f: 'gothic-em', cap: 95.1, x: 182.2, y: 539, k: 'black', tr: -0.01 } ] }    // tr spaces the letters
```

Lengths are millimetres from the top left. Bars, discs, outlines and pictograms go in `items` too; `src/road.ts` describes each.

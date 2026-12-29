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

It is a separate entry because the data is about half a megabyte. In the maker, open `roads.html`: search by
number, title or wording, fill in the fields and download SVG or PNG. `roads.html#R-001-u` opens one sign and
`?section=warning` one section.

**These are pictures, not fabrication drawings.** Do not make a sign for a road from them.

## What signs share

A sign is a standard blank in its colours, with parts and lettering on it. Anything two signs share is named, not drawn again:

- **Blanks**, in `src/roadBlanks.ts`: 30 of them, each with its corner radius and where its border stands. A border's corners
  share the blank's centres, so the band is even all the way round.
- **Signs on signs.** 46 signs show another: the school sign on `PS-001-xxx` is `PS-001`, made smaller.
- **Parts**, in `src/roadParts.ts`: 51 plain shapes, such as bends, forks, lozenges and tracks, and five kinds of arrow. Twenty
  outlines that only one sign has stay with that sign.
- **Pictograms**, in `src/roadSymbols.ts`.
- **Lettering**: one table of letter spacing for each face, in `src/roadSpacing.ts`. Lines of about the same size on a sign share a
  height and a face where the catalogue's do. Of the 928 signs with lettering, 778 use one face and 116 use two.

## What was measured and what was not

The Province does not allow its material to be reproduced without written permission, so its pictures are not in this
repository and its pictograms were not traced.

- **Measured from the catalogue:** sizes, borders, colours, wording, where each line stands, and plain geometry such as arrows,
  lane lines, circles, triangles, chevrons and checkers.
- **Pictograms:** 40 come from the US Federal Highway Administration's Standard Highway Signs, which are in the public domain.
  28 were drawn for this library from plain shapes, such as the trucks, the car on rails, the golf cart and the charger, and the hand
  on the push button is half and half. Each shows what the original shows, facing the same way, in the same place and at the same size,
  but the drawing is another: the walking figure is the US one, a truck may have another cab. That goes for the 275 signs that carry
  one. `roadSymbols(sign)` names each and its source.
- **Lettering:** Highway Gothic from the public-domain US chart, or our own Guide alphabet where the ministry uses Clearview,
  a licensed typeface. Each group of lines takes the nearest face, spaced to the measured length but never stretched. The ministry's
  strokes are often a little heavier. A few signs are lettered in Helvetica or Times: those use Arimo and Tinos, from `src/plain.ts`.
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
| Regulatory | 267 | 0.53 | 0.68 | 0.86 |
| Warning | 179 | 0.50 | 0.82 | 0.93 |
| Construction | 226 | 0.61 | 0.90 | 0.94 |
| Guide | 97 | 0.42 | 0.66 | 0.79 |
| Information | 192 | 0.45 | 0.64 | 0.80 |
| Service and attraction | 120 | 0.40 | 0.54 | 0.68 |
| Parking and stopping | 46 | 0.62 | 0.74 | 0.80 |
| Pedestrian and school | 49 | 0.55 | 0.69 | 0.78 |
| Bicycle | 69 | 0.42 | 0.67 | 0.80 |
| Roundabout | 11 | 0.62 | 0.79 | 0.90 |
| Commercial vehicle | 6 | 0.70 | 0.74 | 0.82 |
| Circle routes | 21 | 0.33 | 0.40 | 0.49 |
| Wine routes | 12 | 0.36 | 0.45 | 0.60 |
| All | 1295 | 0.46 | 0.68 | 0.92 |

An earlier version scored a median of 0.74. It moved single letters, stretched lines and traced outlines, sign by sign, to follow
each picture, so the same thing came out differently from one sign to the next. Standard blanks, whole faces and shared parts give up
some of that score for signs that are consistent.

Reading the low scores:

- A tab is mostly thin lettering, so slightly lighter strokes or a letter a few millimetres off cost a lot. Circle routes, small
  pictures with bold lettering, score 0.40 though they read the same.
- The catalogue's pictures have a hairline round them that is not part of the sign. It is left out here and counts as a miss.
- A hollow field counts as a miss where it is drawn solid, as on every distance tab.
- A stand-in pictogram shares little ink with the one it replaces: most of the service signs.

One score for a whole sign hides a small thing in the wrong place: `PS-001` once had its children well off centre and still scored 0.61.
So these were also measured one by one, on every sign that has them, and what was off was looked at and put right:

- **Pictograms:** the box of each against the original's, which way it faces, and whether it shows the same thing.
- **Slashes:** angle, width, the gap beside them, and that they lie over what they forbid.
- **Lettering:** both ends of each line, its slant, and every line against every face.
- **Borders:** thickness. The rest: colours, and any part of the original with nothing in its place.

Signs of arrows and geometry often pass 0.90. The drawings were also compared with their pictures by eye, on contact sheets, and the
wording read through, so a small slip may remain. The score of each is `overlap` on the sign.

Wikipedia's [Road signs in Canada](https://en.wikipedia.org/wiki/Road_signs_in_Canada) shows about 54 of these signs. The Wikimedia Commons
files we read about name the ministry's own page as their source, so they are not a second opinion and were not measured against.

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

The files in `src/roads/` are the source. They were measured by scripts that are not kept.
Edit a sign there and run `npm run overlay:roads -- --sheet <number>` to see it beside the original:

```ts
{ id: 'C-024', blank: 'plate', colors: ['orange', 'black'], width: 600, height: 600,        // field, then border
  items: [
    { t: 'FOR', f: 'gothic-em', cap: 96.5, y: 156.8, k: 'black', tr: 0.1 },                 // tr spaces the letters
    { t: '88', f: 'gothic-em', cap: 203, y: 413.7, k: 'black', tr: 0.03, v: 'number' },     // v makes it a field
    { t: 'km', f: 'gothic-em', cap: 96.5, y: 541.2, k: 'black', tr: 0.1 } ] }
```

A sign on a sign is `{ sign: 'PS-001', at: [x, y, width] }`, where `x` and `y` are its middle.

Lengths are millimetres from the top left. Arrows, rings, panels, parts and pictograms go in `items` too; `src/road.ts` describes each.

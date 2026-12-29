# sheetmetalsigns

Street name signs as inline SVG or Canvas, including `OffscreenCanvas` in a
worker. No runtime dependencies. The dimensions are visual estimates for
scenes, not fabrication specifications.

[Try Sign Maker](https://tactile.earth/signs/) to preview your street on
120 designs and download a transparent PNG. Local examples appear by default;
type a name to compare it across cities, or clear it to restore the examples.
These are city-inspired illustrations, not exact reproductions of municipal standards.
For example, Athens uses drawn capitals based on the [Ermou plaque](https://commons.wikimedia.org/wiki/File:Place_name_sign,_Odos_Ermou_(cropped).jpg).
Cinzel approximates carved Roman lettering, Stardos Stencil suggests Venice’s
[painted nizioleti](https://www.anordestdiche.com/cosa-sono-i-nizioleti-sui-muri-di-venezia-indicano-i-nomi-delle-calli/),
and Roboto Slab stands in for Vienna’s [Lapidar](https://www.derstandard.at/story/2000146385707/grafikdesigner-erwin-k-bauerdie-schrift-des-strassenschilds-wirkt-irgendwie-gemuetlich).

Choose a city and neighbourhood explicitly (e.g. `toronto-koreatown` or
`london-banglatown`). Chinatown variants cover San Francisco, New York,
Los Angeles, Honolulu, Vancouver and London. Only street-name plates are
included, not standalone neighbourhood markers.

Link directly to a style with `https://tactile.earth/signs/#warsaw`.
`letteringFor(style, sign)` lists the renderer's font stacks and drawn lettering.
The maker notes real-world typefaces separately where known.

Search for a city or use **Local example** on a national design.
[South Korea](https://tactile.earth/signs/#korea) groups Gimpo, [Busan](https://tactile.earth/signs/#busan),
Incheon, Daegu, Daejeon, Gwangju and Seoul under the [national road-name standard](https://law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1024555011&chrClsCd=010202).
[Japan](https://tactile.earth/signs/#japan) shows Yokohama, [Osaka](https://tactile.earth/signs/#osaka),
Nagoya, Sapporo and Fukuoka on the [119-B crossing-street plate](https://www.mlit.go.jp/road/sign/sign/douro/ichiran.pdf).
These examples illustrate a shared format, not a claim that every street has that plate.
Existing Japanese city IDs still render `japan`; the library's `seoul` ID
still prefers Seoul Namsan when installed. The maker uses `korea` for Seoul.

[Fukuoka · Tenjin 2006](https://tactile.earth/signs/#fukuoka-tenjin) is a separate
historical design. Its gray face and green marker strip are based on
[GK Graphics’ photographs](https://www.gk-graphics.jp/archives/works/works-145)
of a [temporary pedestrian wayfinding trial](https://tenjin.keizai.biz/headline/801/),
not a citywide standard. Set `block` to a marker such as `#0` or leave it blank.

[British Columbia](docs/british-columbia.md) has a catalogue: 33 provincial, city and Indigenous-language
name signs drawn as data, each with its sources, its limits and, where possible, an overlap score against the original.
Choose the region in the maker or add `?region=british-columbia` to its address.
[British Columbia's road signs](docs/british-columbia-road-signs.md) are in `sheetmetalsigns/roads`: 1,295 drawings from the
ministry's standard catalogue, with editable numbers and names, each scored against its original. The maker has them at `roads.html`.
`vancouver` is now the black blade in photographs from 2011 to 2025; the earlier imagined design is `vancouver-blue`.

The regional examples include [Brisbane's CBD blade](https://docs.brisbane.qld.gov.au/standard-drawings/v23-City-Plan/3000-series-Traffic-management/BSD-3102-C-Street-name-plate-setout-sign-code-G5-2.pdf),
[Auckland's street-name blade](https://at.govt.nz/media/165098/1009-street-name-blade-design-all-other-cbd.pdf)
and [Edmonton's quadrant signs](https://www.edmonton.ca/public-files/assets/document?path=PDF/Guidelines_for_Street_Identification_Signs.pdf).
Other examples, including Hyderabad, Ahmedabad, Karachi and Lahore, are
interpretations rather than verified city standards.

`dubai` uses black on white. `dubai-zaabeel` depicts the red horse plate from Zaa'beel 1, not a citywide
colour. [Dubai uses five colours across its areas](https://www.wam.ae/en/article/c2mg2z8-urban-planning-committee-rta-and-dubai).

Sydney follows [City of Sydney drawing 6.2.1](https://www.cityofsydney.nsw.gov.au/-/media/corporate/files/publications/design-codes-technical-specifications/sydney-streets-technical-specifications-2025/standard-drawings/c6-road-signage-and-pavement-markings.pdf#page=2)
and the [George Street blade](https://commons.wikimedia.org/wiki/File:George_Street,_Sydney_sign.jpg).
Use `block` for the optional address range. Gill Sans Regular is used when
installed; bundled Cabin Regular provides the fallback and layout metrics.

```js
import { draw, loadFonts, measure, toSVG } from 'sheetmetalsigns'

const style = 'london'
const sign = { name: 'Oxford Street', district: 'W1' }
const { width, height } = measure(style, sign)
const canvas = document.querySelector('canvas')
canvas.width = 640
canvas.height = Math.round(640 * height / width)
await loadFonts(style, sign, { base: '/fonts/' })
draw(canvas.getContext('2d'), style, sign, canvas)
const svg = toSVG(style, sign)
```

Serve `fonts/` at `base` and **await `loadFonts` before drawing**. It loads
only the files returned by `fontsFor(style, sign)` (`family`, `weight`, `file`),
once per font set, including concurrent calls. It defaults to `document.fonts`
or the worker's `self.fonts`; pass `fontSet` to target another realm. Use an
absolute base URL in a blob worker. `draw` throws if a required face isn't
loaded. Insert the SVG **inline** in the same document: the string references
font families, not embedded binaries. An isolated SVG viewer needs those
faces registered separately.

## Transit lettering

```js
import { loadTransitFonts } from 'sheetmetalsigns'

const text = 'Baker Street'
const { family, weight } = await loadTransitFonts('tube', text, { base: '/fonts/' })
ctx.font = `${weight} 36px ${family}`
ctx.fillText(text, 16, 48)
```

`transitFont(system, text)` returns `{ family, weight, fonts }` without loading.
`loadTransitFonts` returns the same descriptor after loading the required files.
Measure after loading; fit long labels by reducing the font size or widening the
panel, not by passing a maximum width to `fillText`. These are visual choices,
not agency endorsements or exact reproductions.

| System IDs | Type choice |
| --- | --- |
| `nyc`, `bart`, `chicago`, `sao-paulo` | Local Helvetica first, then Helvetica Neue, Arial and sans-serif. No Helvetica files are distributed. |
| `washington` | Local [Helvetica Now Medium](https://www.wmata.com/initiatives/plans-and-projects/wayfinding/wayfinding-faq.html), then the Helvetica stack. |
| `tube` | Daikonic Transit Sans 600, not Johnston. London street plates retain Archivo Narrow. |
| `metro`, `mrt` | Barlow Condensed for Paris and Singapore, in place of Parisine and [Stroudley](https://jooferj.github.io/resources/tsm/LTA%20Transit%20Signage%20Manual%20Volume%201.pdf). Singapore adds device Chinese and Tamil. |
| `muni`, `vta`, `skyline`, `mexico-city`, `bangkok` | [Barlow](https://github.com/jpt/barlow) 600, including Hawaiian ʻokina and kahakō. Thai uses device Noto Sans Thai when installed. Barlow is not the Bay Area's [FF Transit](https://mtc.ca.gov/sites/default/files/documents/2026-02/RegionalNetworkIdentityDesignGuide260217.pdf). |
| `mtr` | Local Source Sans 3, plus MetroSong TC for Han text only (4 MB). |
| `tokyo-metro`, `toei` | Device Japanese Gothic faces, including Noto Sans JP. |
| `stockholm`, `prague` | Overpass 600 instead of [SL Gothic](https://www.red-dot.org/project/sl-stockholm-public-transport-25816/) and [Metron](https://luc.devroye.org/fonts-48695.html). |

## Inputs and geometry

`styleFor({ city, country, lat, lon })` returns a style ID or `undefined`.
See the [full list of style IDs and examples](demo/signs.js). Most styles
require a city name. City boxes and the polygons for New York, the French
Quarter and Waikīkī are approximate. Honolulu defaults to `honolulu`;
coordinates inside Waikīkī or the neighbourhood name select `waikiki`.
Los Angeles defaults to `los-angeles`; choose `los-angeles-historic` for
the [mid-century shotgun sign](https://militantangeleno.blogspot.com/2011/03/signs-of-times.html).
Supply coordinates for New Orleans or explicitly name the French Quarter.
Country codes are case-insensitive
(two-letter codes such as `US`, `GB`, `FR`, `DE`, `JP`, `HK`, `KR`). A conflicting country rules out
a match. `KR` alone selects Korea.

Choose `generic` yourself for a plain slate sign with the name as written, an optional smaller `name2` and `green: true` for a green plate. `styleFor` never picks it.

`Sign` requires `name`. Other fields are optional:

- `name2`: a second line, such as a romanisation, local script or short
  biography in Rio. `name3` adds a third line in Jerusalem, Urdu in Hyderabad
  or the Marathi district in Mumbai. [New Delhi](https://www.newindianexpress.com/cities/delhi/2024/Dec/20/delhi-diversity-signages-to-have-info-in-four-languages)
  takes Hindi, English, Punjabi and Urdu in `name` through `name4`. Guangzhou
  uses `name3` and `name4` for the left and right cross streets. No automatic
  translation is performed. In the French Quarter `name2`
  overrides the [sourced French names](src/names.ts). The list includes
  historical names; individual modern plates may differ.
- `block`: string or number; `arrow`: `'left'` or `'right'`; `suffixDirection`:
  e.g. `'W'` for a Los Angeles block.
- `outer`: the end away from the pole, `'left'` or `'right'`. Switch it for
  the back face of a Los Angeles, Korean, Tokyo or Hong Kong sign. It moves
  the slant, point or chevron without reversing the lettering or Korean range
  arrow. If omitted, the shape follows `arrow`, then defaults to `'left'`.
- `district`: postcode, district, neighbourhood or directional quadrant.
  `range: { from, to }` supplies addresses in Korea, Shanghai, Warsaw, Szczecin,
  Brisbane, Rio and [São Paulo](https://www.cetsp.com.br/media/1469459/PlacaIdentVLogradRev00.pdf).
  São Paulo uses `block` for the CEP and `name2` for the short street name.
  In Chennai `district` is the zone and `block` the ward.
  In Shanghai, `suffixDirection: 'N'` selects the north/south axis and `outer: 'right'` swaps the ends.

`abbreviate(style, name)` returns the displayed `name`, `prefix` and `suffix`.
`measure` needs no canvas or loaded fonts. It returns total `width` and
`height`, `plate: { x, y, width, height }` for the main plate, and `outline`,
an array of polygons of `[x, y]` points. All coordinates are metres from the
top left, y down. Close each ring and union the solid parts; curves are sampled.
`draw` fits and centres the whole drawing in `{ width, height }` pixels, or
accepts pixels per metre as a number or `{ scale }`. It leaves the surrounding
pixels untouched, so clear reused canvases first.

Street fonts keep their natural proportions. Berlin uses [DINish](https://github.com/playbeing/dinish)
as a German road-sign approximation, not a replica of Berlin street lettering.
San Francisco, New York, both Los Angeles styles, Honolulu and Chicago use centre-line lettering.
San Francisco fits stock blanks by changing letter widths and spacing; names
too long for the narrowest series get a longer blank. Unsupported runs use
Overpass. Characters outside the bundled coverage, including Japanese,
Chinese, Bengali, Arabic, Hebrew, Thai, Devanagari, Gurmukhi, Kannada,
Gujarati, Tamil, Telugu and uncommon Hangul,
require device fonts. Plain signs measure them
on a canvas when available and estimate by script otherwise. See [FONTS.md](FONTS.md) for file sizes and licenses.

## Development

Use `npm ci`, `npm test` and `npm run build`. Serve the repository root with
any static server and open `/demo/`, or run `npm run demo` and visit
`http://127.0.0.1:8000/demo/`. With Playwright Chromium installed,
`npm run preview` checks both renderers and a worker and saves `.pictures/`.

`npm run maker` builds the standalone Sign Maker in `maker/dist/`. Serve that
directory at `/signs/` or any other directory URL with a trailing slash.

The WOFF2 files and advances are checked in. Only regeneration (`npm run fonts`)
needs Python 3 with `fonttools[woff]`. The script reads Fontsource packages,
checks name reservations, subsets Gothic A1 and regenerates the inventory.
The two transit-only assets use the pinned sources in [FONTS.md](FONTS.md):
copy the upright Daikonic WOFF2 unchanged with its OFL and NOTICE, and run
`fonttools ttLib.woff2 compress MetroSongTC-Medium.ttf -o fonts/MetroSongTC-Medium.woff2`
with the upstream LICENSE alongside as `fonts/MetroSong-OFL.txt`.
Code: [MIT](LICENSE). Bundled fonts: SIL OFL 1.1 or Apache 2.0 (Roboto Slab).

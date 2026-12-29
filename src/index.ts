import { chicago, historicLA, honolulu, losAngeles, massachusettsMaroon, massachusettsRed,
  melrose, newOrleans, newYork, northAndover, sanFrancisco, waikiki } from './america.js'
import { berlin, generic, hongKong, korea, london, paris, seoul, tokyo } from './world.js'
import { europe } from './europe.js'
import { americas } from './americas.js'
import { asia } from './asia.js'
import { east } from './east.js'
import { india } from './india.js'
import { urduArabic } from './urduArabic.js'
import { oceania } from './oceania.js'
import { northAmerica } from './northAmerica.js'
import { britain } from './britain.js'
import { brazil } from './brazil.js'
import { indianMetros } from './indianMetros.js'
import { bc } from './bc.js'
import { towns } from './bcTowns.js'
import { japan } from './japan.js'
import { neighbourhoods } from './neighbourhoods.js'
import { dimensions, needed, paint, svg, type Context, type Size } from './drawing.js'
import { load, type FontOptions } from './fonts.js'
import type { Sign, StyleId } from './names.js'

export { abbreviate, styleFor, type Location, type Sign, type StyleId } from './names.js'
export type { Box, Context, Measurement, Point, Size } from './drawing.js'
export type { Font, FontOptions } from './fonts.js'
export { transitFont, loadTransitFonts, type TransitSystem } from './transit.js'

export const styles = {
  'san-francisco': sanFrancisco, 'new-york': newYork, 'los-angeles': losAngeles,
  london, 'new-orleans': newOrleans, korea, paris, berlin, tokyo, 'hong-kong': hongKong,
  'north-andover': northAndover, melrose, 'massachusetts-red': massachusettsRed,
  'massachusetts-maroon': massachusettsMaroon, seoul, generic,
  'los-angeles-historic': historicLA, honolulu, waikiki, chicago,
  ...europe, ...americas, ...asia, ...east, ...india, ...urduArabic, ...neighbourhoods,
  ...oceania, ...northAmerica, ...britain, ...brazil, ...indianMetros, ...japan, ...bc, ...towns,
}

function layout(style: StyleId, sign: Sign) {
  if (!sign.name.trim()) throw new RangeError('A street name is required')
  return styles[style](sign)
}

export function measure(style: StyleId, sign: Sign) {
  return dimensions(layout(style, sign))
}

export function fontsFor(style: StyleId, sign: Sign) {
  return needed(layout(style, sign))
}

export function letteringFor(style: StyleId, sign: Sign) {
  const families = new Set<string>()
  for (const item of layout(style, sign).items) {
    if (item.kind === 'text') families.add(item.family)
    else if (item.kind === 'path' && item.lettering) families.add(item.lettering)
    else if (item.kind === 'path' && item.clip) families.add('Drawn lettering')
  }
  return [...families]
}

export function loadFonts(style: StyleId, sign: Sign, options: FontOptions) {
  return load(fontsFor(style, sign), options)
}

export function draw(ctx: Context, style: StyleId, sign: Sign, size: Size) {
  paint(ctx, layout(style, sign), size)
}

export function toSVG(style: StyleId, sign: Sign) {
  return svg(layout(style, sign))
}
export { formatFor, formatPeriod, inOrder, sectionsFor, type Evidence, type Family, type Field, type Gap, type Period,
  type Section, type SectionOptions, type SignFormat, type SignRegion, type Source } from './catalogue.js'
export { britishColumbia } from './bcCatalogue.js'
export type { Recipe } from './kit.js'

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
import { renderer } from './renderer.js'
import type { StyleId } from './names.js'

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

export const { measure, fontsFor, letteringFor, loadFonts, draw, toSVG } = renderer<StyleId>(styles)

export { formatFor, formatPeriod, inOrder, sectionsFor, type Evidence, type Family, type Field, type Gap, type Period,
  type Section, type SectionOptions, type SignFormat, type SignRegion, type Source } from './catalogue.js'
export { britishColumbia } from './bcCatalogue.js'
export type { Recipe } from './kit.js'

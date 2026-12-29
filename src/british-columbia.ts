import { bc } from './bc.js'
import { towns } from './bcTowns.js'
import { renderer } from './renderer.js'

/** British Columbia's street-name signs alone, for a page that shows no other place. */
export { britishColumbia } from './bcCatalogue.js'
export { formatFor, formatPeriod, inOrder, sectionsFor, type Evidence, type Family, type Field, type Gap, type Period,
  type Section, type SectionOptions, type SignFormat, type SignRegion, type Source } from './catalogue.js'
export type { Font } from './fonts.js'
export type { Sign } from './names.js'

export const { measure, fontsFor, letteringFor, loadFonts, draw, toSVG } = renderer({ ...bc, ...towns })

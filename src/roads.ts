import { dimensions, paint, svg, type Context, type Size } from './drawing.js'
import { roadSign, type RoadSign } from './road.js'
import { symbols } from './roadSymbols.js'
import { bicycle } from './roads/bicycle.js'
import { circle } from './roads/circle.js'
import { commercial } from './roads/commercial.js'
import { construction } from './roads/construction.js'
import { gaps } from './roads/gaps.js'
import { guide } from './roads/guide.js'
import { information } from './roads/information.js'
import { parking } from './roads/parking.js'
import { pedestrian } from './roads/pedestrian.js'
import { regulatory } from './roads/regulatory.js'
import { roundabout } from './roads/roundabout.js'
import { service } from './roads/service.js'
import { warning } from './roads/warning.js'
import { wine } from './roads/wine.js'

export { roadColors, type RoadColor, type RoadSign } from './road.js'

const ministry = 'https://www2.gov.bc.ca/assets/gov/driving-and-transportation/transportation-infrastructure/engineering-standards-and-guidelines/traffic-engineering-and-safety/traffic-engineering/traffic-signs-and-pavement-markings/standard-traffic-signs/'

export type RoadSection = {
  id: string
  label: string
  /** The ministry's file. Each sign's `page` counts from its first page. */
  url: string
  signs: readonly RoadSign[]
  /** Signs in the file that are not drawn here, by reason. */
  gaps: readonly RoadGap[]
}
export type RoadGap = { reason: keyof typeof gapReasons; signs: readonly (readonly [number: string, title: string])[] }

export const gapReasons = {
  pictogram: 'Uses a ministry pictogram with no free counterpart',
  lettering: 'Its lettering could not be read or matched well enough',
  overlay: 'The drawing did not match the catalogue closely enough',
  business: 'Shows a business name or a one-off order as its example',
  logo: 'Carries a protected logo',
}

const section = (id: keyof typeof gaps, label: string, file: string, signs: readonly RoadSign[], supplemental = false): RoadSection =>
  ({ id, label, url: `${ministry}${supplemental ? 'supplemental' : 'standard'}-traffic-signs/${file}_signs.pdf`, signs, gaps: gaps[id] })

/** The British Columbia Catalogue of Standard Traffic Signs, section by section. */
export const roadSections: readonly RoadSection[] = [
  section('regulatory','Regulatory','regulatory',regulatory),
  section('warning','Warning','warning',warning),
  section('construction','Construction','construction',construction),
  section('guide','Guide','guide',guide),
  section('information','Information','information',information),
  section('service','Service and attraction','service_and_attraction',service,true),
  section('parking','Parking and stopping','parking_and_stopping',parking),
  section('pedestrian','Pedestrian and school','pedestrian_and_school',pedestrian),
  section('bicycle','Bicycle','bicycle',bicycle),
  section('roundabout','Roundabout','roundabout',roundabout),
  section('commercial','Commercial vehicle','commercial_vehicle',commercial),
  section('circle','Circle routes','circle_route',circle,true),
  section('wine','Wine routes','wine_route',wine,true),
]

const all = roadSections.flatMap(s => s.signs), numbered = new Map(all.map(s => [s.id,s]))

/** Finds a sign by its own number, or by the number of any of its sizes. */
export function findRoadSign(number: string): RoadSign | undefined {
  return numbered.get(number) ?? all.find(s => s.sizes.some(([code]) => code === number))
}

/** The parts to fill in, with the catalogue's example for each. */
export function roadFields(sign: RoadSign): { key: string; example: string }[] {
  return sign.items.flatMap(i => {
    if (!('v' in i) || !i.v) return []
    const line = 'sign' in i ? findRoadSign(i.sign)!.items.find(j => 'f' in j) : i
    return line && 'f' in line ? [{ key: i.v, example: line.t }] : []
  })
}

/** Where a sign's pictograms come from: the US public-domain books, or drawn for this library. */
export function roadSymbols(sign: RoadSign): { name: string; from: string }[] {
  const names = (s: RoadSign): string[] => s.items.flatMap(i => 's' in i ? [i.s] : 'sign' in i ? names(findRoadSign(i.sign)!) : [])
  return [...new Set(names(sign))].map(name => ({ name, from: symbols[name].from }))
}

export type RoadValues = Record<string, string>
export const measureRoadSign = (sign: RoadSign, values?: RoadValues) => dimensions(roadSign(sign,values,findRoadSign))
export const roadSignSVG = (sign: RoadSign, values?: RoadValues) => svg(roadSign(sign,values,findRoadSign))
export function drawRoadSign(ctx: Context, sign: RoadSign, size: Size, values?: RoadValues) {
  paint(ctx,roadSign(sign,values,findRoadSign),size)
}

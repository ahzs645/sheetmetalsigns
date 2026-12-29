import { drawing, panel, path, polygon, put, rect, type Drawing, type Outlined, type Point } from './drawing.js'
import { alphabets, type Drawn } from './kit.js'
import { symbols } from './roadSymbols.js'

/**
 * Road signs as data. A sign is a blank, layers from its edge inward, and then marks and lettering,
 * all in millimetres from the top left of the first size listed.
 */
export const roadColors = {
  white: '#ffffff', black: '#1a1716', red: '#e8182d', yellow: '#fff000', orange: '#f47d2a', green: '#007a67',
  blue: '#0056a4', violet: '#3a3c98', brown: '#aa7837', amber: '#fcbe32', pale: '#c4c4c4', lime: '#19a04b', wine: '#bb312f',
}
export type RoadColor = keyof typeof roadColors

export type RoadText = {
  t: string; f: Drawn; cap: number
  /** Where the first letter's space begins, and the baseline. */
  x: number; y: number
  k: RoadColor
  /** Space added after each letter, the width of a space, and letters widened or narrowed. In cap heights. */
  tr?: number; sp?: number; st?: number
  /** What each letter moves by from there, in hundredths of the cap height. */
  dx?: readonly number[]
  /** The field this wording belongs to, for signs ordered with their own number, distance or name. */
  v?: string
}
export type RoadMark = { k: RoadColor } & (
  | { d: string }
  | { r: readonly [x: number, y: number, width: number, height: number, radius?: number] }
  /** A disc, or a ring when `t` gives its thickness. */
  | { o: readonly [x: number, y: number, radius: number]; t?: number }
  | { bar: readonly [x: number, y: number, length: number, width: number, degrees: number] }
  | { s: string; at: readonly [x: number, y: number, width: number, height: number]; flip?: 1 }
)
export type RoadLayer = readonly [inset: number, radius: number, color: RoadColor]
export type RoadSign = {
  id: string
  title: string
  /** Page of the section's file. */
  page: number
  /** Catalogue numbers with their sizes. The first is the size drawn. */
  sizes: readonly (readonly [code: string, width: number, height: number])[]
  width: number
  height: number
  /** A square on its point is `diamond`. Other blanks give their outline. */
  shape?: 'diamond' | { d: string; points: readonly Point[] }
  layers: readonly RoadLayer[]
  items: readonly (RoadText | RoadMark)[]
  /** How far this drawing's ink and the catalogue picture's coincide, from 0 to 1. */
  overlap?: number
}

const rounded = (corners: Point[], radius: number): Point[] => corners.flatMap((corner, i) => {
  if (radius <= 0) return [corner]
  const before = corners[(i+corners.length-1)%corners.length], after = corners[(i+1)%corners.length]
  const unit = ([x,y]: Point): Point => {
    const long = Math.hypot(x-corner[0],y-corner[1])
    return [(x-corner[0])/long,(y-corner[1])/long]
  }
  const a = unit(before), b = unit(after)
  const half = Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1])))/2, reach = radius/Math.tan(half)
  const middle = Math.hypot(a[0]+b[0],a[1]+b[1]), out = radius/Math.sin(half)
  const center: Point = [corner[0]+(a[0]+b[0])/middle*out,corner[1]+(a[1]+b[1])/middle*out]
  const angle = (u: Point) => Math.atan2(corner[1]+u[1]*reach-center[1],corner[0]+u[0]*reach-center[0])
  const from = angle(a)
  let turn = angle(b)-from
  if (turn > Math.PI) turn -= 2*Math.PI
  if (turn < -Math.PI) turn += 2*Math.PI
  return Array.from({ length: 9 }, (_, n): Point =>
    [center[0]+radius*Math.cos(from+turn*n/8),center[1]+radius*Math.sin(from+turn*n/8)])
})

function letters(item: RoadText, words: string): Outlined | undefined {
  const { capital, alphabet, name } = alphabets[item.f], scale = item.cap/capital, stretch = item.st ?? 1
  const glyphs = []
  let x = 0, n = 0
  for (const ch of words) {
    if (ch === ' ') { x += (item.sp ?? .4)*capital; continue }
    const quote = "'’".includes(ch), raised = quote && !alphabet["'"]
    const glyph = alphabet[raised ? ',' : quote ? "'" : ch]
    if (!glyph) return
    const nudge = words === item.t ? (item.dx?.[n++] ?? 0)/100*capital/stretch : 0
    glyphs.push({ d: glyph[1], x: x+nudge, y: raised ? -capital*.78 : 0 })
    x += glyph[0]+(item.tr ?? 0)*capital
  }
  return { kind: 'outlines', name, width: x*scale*stretch, cap: item.cap, scale, glyphs, stretch: item.st }
}

function mark(d: Drawing, item: RoadMark) {
  const color = roadColors[item.k]
  if ('d' in item) path(d,item.d,color)
  else if ('r' in item) {
    const [x,y,width,height,radius = 0] = item.r
    rect(d,x,y,width,height,radius,color)
  } else if ('o' in item) {
    const [x,y,radius] = item.o, r = item.t ? radius-item.t/2 : radius
    rect(d,x-r,y-r,2*r,2*r,r,color,item.t ?? 0)
  } else if ('bar' in item) {
    const [x,y,length,width,degrees] = item.bar, a = degrees*Math.PI/180
    const along: Point = [Math.cos(a)*length/2,Math.sin(a)*length/2], across: Point = [-Math.sin(a)*width/2,Math.cos(a)*width/2]
    polygon(d,([[1,1],[-1,1],[-1,-1],[1,-1]] as const).map(([u,v]): Point => [x+u*along[0]+v*across[0],y+u*along[1]+v*across[1]]),color)
  } else {
    const symbol = symbols[item.s]
    if (!symbol) throw new RangeError(`Unknown symbol ${item.s}`)
    const [x,y,width,height] = item.at, scale = height/symbol.height, stretch = width/symbol.width/scale
    d.items.push({ kind: 'path', d: symbol.d, x: item.flip ? x+width : x, y, scale, stretch: item.flip ? -stretch : stretch, color, stroke: 0 })
  }
}

/** Values for the sign's fields; what is left out keeps the catalogue's example. */
export function roadSign(sign: RoadSign, values: Record<string, string> = {}): Drawing {
  const { width, height, shape } = sign, d = drawing(width,height,height/1000), base = roadColors[sign.layers[0][2]]
  if (!shape) panel(d,base,sign.layers[0][1])
  else if (shape === 'diamond') {
    const square = (inset: number, radius: number) => {
      // Rounding pulls the points in, so the true corners stand outside the drawing.
      const [,edge] = sign.layers[0], reach = edge*(Math.SQRT2-1), cx = width/2, cy = height/2
      const rx = cx+reach-inset*Math.SQRT2, ry = cy+reach-inset*Math.SQRT2
      return rounded([[cx,cy-ry],[cx+rx,cy],[cx,cy+ry],[cx-rx,cy]],radius)
    }
    sign.layers.forEach(([inset,radius,color], i) => polygon(d,square(inset,radius),roadColors[color],!i))
  } else {
    path(d,shape.d,base)
    d.outline.push([...shape.points])
  }
  if (!shape) for (const [inset,radius,color] of sign.layers.slice(1)) {
    rect(d,inset,inset,width-2*inset,height-2*inset,radius,roadColors[color])
  }
  for (const item of sign.items) {
    if (!('t' in item && 'f' in item)) { mark(d,item as RoadMark); continue }
    const words = item.v && values[item.v]?.trim() || item.t
    const run = letters(item,words), own = letters(item,item.t)
    if (!run || !own) throw new RangeError(`${sign.id} cannot be lettered with ${JSON.stringify(words)}`)
    // Other wording takes the middle of the room the example had.
    put(d,run,item.x+(own.width-run.width)/2,item.y,roadColors[item.k])
  }
  return d
}

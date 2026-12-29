import type { Point } from './drawing.js'

/**
 * The blanks road signs are made on. A sign names one, and takes its corners, its border and the border's
 * place from it, so signs of a kind are the same but for what is on them. Millimetres, measured from the catalogue:
 * on three bordered signs in four, the border's place and width are within 2 mm of the blank's.
 *
 * `line` is a border set in from the edge, with the field's colour outside it: inset, then width.
 * `edge` is a border that runs to the edge. A border's corners share the blank's centres.
 */
export type RoadBlank = {
  shape: 'plate' | 'diamond' | 'octagon' | 'pentagon' | 'emblem' | 'set'
  radius: number
  line?: readonly [inset: number, width: number]
  edge?: number
}
const plate = (radius: number, line?: readonly [number, number], edge?: number): RoadBlank => ({ shape: 'plate', radius, line, edge })

export const roadBlanks = {
  strip: plate(19,[6,5]),
  tab: plate(38,[12,10]),
  plate: plate(38,[12,15]),
  bold: plate(38,[10,18]),
  fine: plate(38,[6,5]),
  badge: plate(32,[8,9]),
  tight: plate(16,[9,19]),
  large: plate(50,[17,19]),
  wide: plate(83,[8,20]),
  banner: plate(95,[4,26]),
  highway: plate(128,[5,20]),
  overhead: plate(135,[9,27]),
  'overhead-bold': plate(205,[5,45]),
  'overhead-inset': plate(125,[35,28]),
  'field-tab': plate(38,undefined,12),
  field: plate(38,undefined,16),
  'field-bold': plate(38,undefined,20),
  'field-large': plate(50,undefined,25),
  plain: plate(38),
  square: plate(0),
  'square-field': plate(0,undefined,20),
  'diamond-450': { shape: 'diamond', radius: 38, line: [12,10] },
  'diamond-600': { shape: 'diamond', radius: 38, line: [12,15] },
  diamond: { shape: 'diamond', radius: 50, line: [15,15] },
  'diamond-plain': { shape: 'diamond', radius: 50 },
  octagon: { shape: 'octagon', radius: 0, edge: 20 },
  pentagon: { shape: 'pentagon', radius: 38, line: [12,15] },
  /** The slow moving vehicle emblem's triangle, its points cut off. */
  emblem: { shape: 'emblem', radius: 0 },
  /** The STOP and SLOW faces of a traffic control paddle. */
  paddle: { shape: 'octagon', radius: 0, edge: 14 },
  /** Several plates shown together, each with a blank of its own. */
  set: { shape: 'set', radius: 0 },
} as const satisfies Record<string, RoadBlank>
export type RoadBlankName = keyof typeof roadBlanks

/** Rounds a convex outline's corners. The curves share `steps` points each. */
export const rounded = (corners: readonly Point[], radius: number | readonly number[], steps = 8): Point[] => corners.flatMap((corner, i) => {
  const r = typeof radius === 'number' ? radius : radius[i]
  if (r <= 0) return [corner]
  const before = corners[(i+corners.length-1)%corners.length], after = corners[(i+1)%corners.length]
  const unit = ([x,y]: Point): Point => {
    const long = Math.hypot(x-corner[0],y-corner[1])
    return [(x-corner[0])/long,(y-corner[1])/long]
  }
  const a = unit(before), b = unit(after)
  const half = Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1])))/2, reach = r/Math.tan(half)
  const middle = Math.hypot(a[0]+b[0],a[1]+b[1]), out = r/Math.sin(half)
  const center: Point = [corner[0]+(a[0]+b[0])/middle*out,corner[1]+(a[1]+b[1])/middle*out]
  const angle = (u: Point) => Math.atan2(corner[1]+u[1]*reach-center[1],corner[0]+u[0]*reach-center[0])
  const from = angle(a)
  let turn = angle(b)-from
  if (turn > Math.PI) turn -= 2*Math.PI
  if (turn < -Math.PI) turn += 2*Math.PI
  return Array.from({ length: steps+1 }, (_, n): Point =>
    [center[0]+r*Math.cos(from+turn*n/steps),center[1]+r*Math.sin(from+turn*n/steps)])
})

/** The part of a convex or concave outline inside a rectangle. */
export function clipped(points: readonly Point[], [x,y,width,height]: readonly [number, number, number, number]): Point[] {
  let out = [...points]
  for (const [axis,at,keep] of [[0,x,1],[0,x+width,-1],[1,y,1],[1,y+height,-1]] as const) {
    const from = out, inside = (p: Point) => (p[axis]-at)*keep >= 0
    out = from.flatMap((p, i) => {
      const q = from[(i+from.length-1)%from.length], cross = (): Point => {
        const t = (at-q[axis])/(p[axis]-q[axis])
        return [q[0]+(p[0]-q[0])*t,q[1]+(p[1]-q[1])*t]
      }
      return inside(p) ? inside(q) ? [p] : [cross(),p] : inside(q) ? [cross()] : []
    })
  }
  return out
}

/** A blank's outline, `inset` in from its edge, in a box of its overall width and height. */
export function outlineOf({ shape, radius }: RoadBlank, width: number, height: number, inset = 0): Point[] {
  const r = Math.max(0,radius-inset), w = width, h = height, i = inset
  if (shape === 'plate') return rounded([[i,i],[w-i,i],[w-i,h-i],[i,h-i]],r)
  if (shape === 'diamond') {
    // Rounding pulls the points in, so the square's true corners stand outside the drawing.
    const reach = radius*(Math.SQRT2-1)-i*Math.SQRT2, rx = w/2+reach, ry = h/2+reach
    return rounded([[w/2,h/2-ry],[w/2+rx,h/2],[w/2,h/2+ry],[w/2-rx,h/2]],r)
  }
  if (shape === 'octagon') {
    const cut = (w-2*i)*(1-Math.SQRT1_2)
    return [[i+cut,i],[w-i-cut,i],[w-i,i+cut],[w-i,h-i-cut],[w-i-cut,h-i],[i+cut,h-i],[i,h-i-cut],[i,i+cut]]
  }
  if (shape === 'emblem') return [[.402*w,0],[.598*w,0],[w,.806*h],[.911*w,h],[.089*w,h],[0,.806*h]]
  // A school sign: a square with its top corners cut to a point at 45 degrees.
  const reach = radius*(Math.SQRT2-1), top = -reach+i*Math.SQRT2, eave = w/2-reach+i*(Math.SQRT2-1)
  return rounded([[w/2,top],[w-i,eave],[w-i,h-i],[i,h-i],[i,eave]],r)
}

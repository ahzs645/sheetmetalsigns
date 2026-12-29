import { drawing, path, polygon, put, rect, type Drawing, type Outlined, type Point } from './drawing.js'
import { alphabets, type Drawn } from './kit.js'
import { clipped, outlineOf, roadBlanks, rounded, type RoadBlank, type RoadBlankName } from './roadBlanks.js'
import { parts } from './roadParts.js'
import { roadSpacing } from './roadSpacing.js'
import { symbols } from './roadSymbols.js'

/**
 * Road signs as data. A sign is a standard blank in its colours, with parts and lettering on it, all in millimetres
 * from the top left of the size drawn. Whatever two signs share is named, not drawn twice: blanks, arrows, rings,
 * plain shapes, pictograms, and whole signs shown on other signs.
 */
export const roadColors = {
  white: '#ffffff', black: '#1a1716', red: '#e8182d', yellow: '#fff000', orange: '#f47d2a', green: '#007a67',
  blue: '#0056a4', violet: '#3a3c98', brown: '#aa7837', amber: '#fcbe32', pale: '#c4c4c4', lime: '#19a04b', wine: '#bb312f',
}
export type RoadColor = keyof typeof roadColors

export type RoadText = {
  t: string; f: Drawn; cap: number
  /** The line's middle, or the sign's when left out, and the baseline. */
  x?: number; y: number
  k: RoadColor
  /** Space added after each letter, and the width of a space, in cap heights. */
  tr?: number; sp?: number
  /** The field this wording belongs to, for signs ordered with their own number, distance or name. */
  v?: string
}
/** Where a part stands: its middle, and its height. */
export type RoadPlace = readonly [x: number, y: number, height: number]
export type RoadMark =
  | { k: RoadColor; d: string }
  | { k: RoadColor; r: readonly [x: number, y: number, width: number, height: number, radius?: number] }
  /** The part of the sign's field inside a rectangle, following its corners. `through` colours the margin outside the border too. */
  | { k: RoadColor; area: readonly [x: number, y: number, width: number, height: number]; through?: 1 }
  /** A disc, or a ring when `t` gives its thickness. */
  | { k: RoadColor; o: readonly [x: number, y: number, radius: number]; t?: number }
  | { k: RoadColor; bar: readonly [x: number, y: number, length: number, width: number, degrees: number] }
  /** The red ring and slash. `lean` turns the slash to rise to the right. */
  | { no: readonly [x: number, y: number, radius: number]; lean?: 1 }
  | { k: RoadColor; arrow: readonly [x: number, y: number, tipX: number, tipY: number]; w: number; kind?: RoadArrow; both?: 1 }
  /** A pictogram, or a plain shape from the parts. */
  | { k: RoadColor; s: string; at: RoadPlace; flip?: 1; turn?: number }
  | { k: RoadColor; p: string; at: RoadPlace; flip?: 1; turn?: number }
  /** Another sign of the catalogue, shown on this one. The third number is its width. `v` makes its wording a field of this sign. */
  | { sign: string; at: readonly [x: number, y: number, width: number]; v?: string }
  /** A blank of its own on this sign, or beside another. `scale` shows its corners and border smaller than made. */
  | { blank: RoadBlankName; colors: RoadColors; at: readonly [x: number, y: number, width: number, height?: number, scale?: number] }
export type RoadColors = readonly [field: RoadColor, border?: RoadColor]
export type RoadSign = {
  id: string
  title: string
  /** Page of the section's file. */
  page: number
  /** Catalogue numbers with their sizes. */
  sizes: readonly (readonly [code: string, width: number, height: number])[]
  blank: RoadBlankName
  colors: RoadColors
  /** The size drawn. A diamond's is from point to point. */
  width: number
  height: number
  items: readonly (RoadText | RoadMark)[]
  /** How far this drawing's ink and the catalogue picture's coincide, from 0 to 1. */
  overlap?: number
}

/**
 * One arrow, in the proportions the catalogue uses: the head's width in shaft widths, and in head widths how far back
 * its barbs stand, how far back it meets the shaft, and how much wider the shaft's foot is than its neck.
 */
const arrows = {
  road: { head: 2.85, barb: .74, neck: .69, foot: 1 },
  bold: { head: 2.6, barb: .74, neck: .69, foot: 1 },
  guide: { head: 3.5, barb: .76, neck: .7, foot: 1.2 },
  ahead: { head: 5.1, barb: .5, neck: .46, foot: 1 },
  wide: { head: 1.82, barb: .74, neck: .69, foot: 1 },
}
export type RoadArrow = keyof typeof arrows

function arrow(d: Drawing, [x,y,tipX,tipY]: readonly [number, number, number, number], w: number, kind: RoadArrow, both: boolean, color: string) {
  const { head, barb, neck, foot } = arrows[kind], h = head*w, long = Math.hypot(tipX-x,tipY-y)
  const ux = (tipX-x)/long, uy = (tipY-y)/long
  // Along the arrow from its tip, and across it.
  const at = ([back,side]: Point): Point => [tipX-ux*back-uy*side,tipY-uy*back+ux*side]
  const corners: Point[] = [], radii: number[] = []
  const add = (point: Point, radius: number) => { corners.push(point); radii.push(radius) }
  // Rounding shortens a corner, so the points it rounds stand a little further out.
  const half = w/2, wing = h*.535, back = barb*h+h*.03, tip = h*.05, end = long
  const side = (sign: 1 | -1): [Point, number][] => [
    [[back,sign*wing],h*.05],[[neck*h,sign*half/(both ? 1 : foot**.5)],0],
    ...both ? [[[end-neck*h,sign*half],0],[[end-back,sign*wing],h*.05]] as [Point, number][] : [[[end,sign*half*foot**.5],0]] as [Point, number][]]
  add([-tip*.45,0],tip*.6)
  for (const [p,r] of side(1)) add(p,r)
  if (both) add([end+tip*.45,0],tip*.6)
  for (const [p,r] of side(-1).reverse()) add(p,r)
  polygon(d,rounded(corners.map(at),radii,4),color)
}

/** A line of lettering, its width without the space after the last letter. */
function letters(item: RoadText, words: string): Outlined | undefined {
  const { capital, alphabet, name } = alphabets[item.f], scale = item.cap/capital, glyphs = [], track = (item.tr ?? 0)*capital
  const spacing = roadSpacing[item.f] ?? {}
  let x = 0
  for (const ch of words) {
    if (ch === ' ') { x += (item.sp ?? .4)*capital; continue }
    const quote = "'’".includes(ch), raised = quote && !alphabet["'"]
    const glyph = alphabet[raised ? ',' : quote ? "'" : ch]
    if (!glyph) return
    const [before,after] = spacing[ch] ?? [0,0]
    x += before*capital/100
    glyphs.push({ d: glyph[1], x, y: raised ? -capital*.78 : 0 })
    x += glyph[0]+after*capital/100+track
  }
  return { kind: 'outlines', name, width: (x-track)*scale, cap: item.cap, scale, glyphs }
}

type Find = (id: string) => RoadSign | undefined

/** Lays one drawing on another, `scale` times its size. */
function lay(d: Drawing, from: Drawing, x: number, y: number, scale: number) {
  for (const i of from.items) {
    if (i.kind === 'rect') d.items.push({ ...i, x: x+i.x*scale, y: y+i.y*scale, width: i.width*scale, height: i.height*scale, radius: i.radius*scale, stroke: i.stroke*scale })
    else if (i.kind === 'path') d.items.push({ ...i, x: x+i.x*scale, y: y+i.y*scale, scale: i.scale*scale })
  }
}

function blank(d: Drawing, name: RoadBlankName, [field,border = field]: RoadColors, width: number, height: number) {
  if (name === 'set') return
  const made: RoadBlank = roadBlanks[name], { edge, line } = made
  const layer = (inset: number, color: RoadColor, metal = false) => polygon(d,outlineOf(made,width,height,inset),roadColors[color],metal)
  layer(0,edge ? border : field,true)
  if (edge) layer(edge,field)
  if (line) { layer(line[0],border); layer(line[0]+line[1],field) }
}

function mark(d: Drawing, sign: RoadSign, item: RoadMark, values: Record<string, string>, find: Find) {
  if ('no' in item) {
    const [x,y,radius] = item.no, width = radius*.2
    rect(d,x-radius+width/2,y-radius+width/2,2*radius-width,2*radius-width,radius-width/2,roadColors.red,width)
    mark(d,sign,{ k: 'red', bar: [x,y,2*radius-width,width,item.lean ? -45 : 45] },values,find)
  } else if ('sign' in item) {
    const other = find(item.sign)
    if (!other) throw new RangeError(`${sign.id} shows ${item.sign}, which is not in the catalogue`)
    const [x,y,width] = item.at, scale = width/other.width
    const words = item.v && values[item.v]?.trim(), shown = words ? { ...other, items: other.items.map(i => 'f' in i ? { ...i, t: words } : i) } : other
    lay(d,roadSign(shown,{},find),x-width/2,y-other.height*scale/2,scale)
  } else if ('blank' in item) {
    const [x,y,width,height = width,scale = 1] = item.at
    const small = drawing(width/scale,height/scale,1)
    blank(small,item.blank,item.colors,width/scale,height/scale)
    lay(d,small,x-width/2,y-height/2,scale)
  } else {
    const color = roadColors[item.k]
    if ('d' in item) path(d,item.d,color)
    else if ('r' in item) {
      const [x,y,width,height,radius = 0] = item.r
      rect(d,x,y,width,height,radius,color)
    } else if ('area' in item) {
      const made: RoadBlank = roadBlanks[sign.blank], line = made.line, inset = made.edge ?? (line ? line[0]+line[1] : 0)
      const layer = (by: number, fill: string) => polygon(d,clipped(outlineOf(made,sign.width,sign.height,by),item.area),fill)
      if (item.through && line) { layer(0,color); layer(line[0],roadColors[sign.colors[1] ?? sign.colors[0]]) }
      layer(inset,color)
    } else if ('o' in item) {
      const [x,y,radius] = item.o, r = item.t ? radius-item.t/2 : radius
      rect(d,x-r,y-r,2*r,2*r,r,color,item.t ?? 0)
    } else if ('bar' in item) {
      const [x,y,length,width,degrees] = item.bar, a = degrees*Math.PI/180
      const along: Point = [Math.cos(a)*length/2,Math.sin(a)*length/2], across: Point = [-Math.sin(a)*width/2,Math.cos(a)*width/2]
      polygon(d,([[1,1],[-1,1],[-1,-1],[1,-1]] as const).map(([u,v]): Point => [x+u*along[0]+v*across[0],y+u*along[1]+v*across[1]]),color)
    } else if ('arrow' in item) arrow(d,item.arrow,item.w,item.kind ?? 'road',!!item.both,color)
    else {
      const [x,y,high] = item.at, shape = 's' in item ? symbols[item.s] : parts[item.p]
      if (!shape) throw new RangeError(`Unknown shape ${'s' in item ? item.s : item.p}`)
      const scale = high/shape.height, wide = shape.width*scale
      d.items.push({ kind: 'path', d: shape.d, x: item.flip ? x+wide/2 : x-wide/2, y: y-high/2, scale,
        stretch: item.flip ? -1 : undefined, turn: item.turn ? [item.turn,shape.width/2,shape.height/2] : undefined, color, stroke: 0 })
    }
  }
}

/** Values for the sign's fields; what is left out keeps the catalogue's example. */
export function roadSign(sign: RoadSign, values: Record<string, string> = {}, find: Find = () => undefined): Drawing {
  const { width, height } = sign, d = drawing(width,height,height/1000)
  blank(d,sign.blank,sign.colors,width,height)
  for (const item of sign.items) {
    if (!('t' in item && 'f' in item)) { mark(d,sign,item as RoadMark,values,find); continue }
    const words = item.v && values[item.v]?.trim() || item.t, run = letters(item,words)
    if (!run) throw new RangeError(`${sign.id} cannot be lettered with ${JSON.stringify(words)}`)
    put(d,run,(item.x ?? width/2)-run.width/2,item.y,roadColors[item.k])
  }
  return d
}

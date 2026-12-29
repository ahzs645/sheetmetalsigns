import { drawing, panel, polygon, put, rect, type Drawing, type Outlined, type Point } from './drawing.js'
import { capRatio, coverage, label } from './fonts.js'
import { capital as guideCapital, guide } from './guide.js'
import { capital as plainCapital, plain } from './plain.js'
import { capital as highwayCapital, highway } from './highway.js'
import type { Sign } from './names.js'

/**
 * One renderer for flat street signs described as data, after PlateForge's plate kit.
 * Lengths are millimetres from the top left, y down. A city that needs its own
 * artwork adds it through `art`; the lettering and the blank stay in the recipe.
 */
type Family = Parameters<typeof label>[1]
/** Highway Gothic by series, and the guide-sign lettering by width, are drawn; the rest are bundled faces. */
export type Face = keyof typeof alphabets | Family

/** The parts a name splits into, then the sign's own fields. A leading `=` is literal text. */
export type Token = 'street' | 'type' | 'street2' | 'type2' | 'name' | 'first' | 'last' | 'name2' | 'name3' | 'block' |
  'district' | `=${string}`

export type Cell = {
  text: Token
  cap: number
  /** Baseline, from the top of the blade. */
  y: number
  face?: Face
  /** Capitals throughout, or in words only, which leaves `3rd` as it is. */
  caps?: boolean | 'words'
  color?: string
  /** Draws a comma written after its letter (U+0315) over it, where the sign does. The name itself is unchanged. */
  commaAbove?: boolean
  /** Space added between letters, in cap heights. Negative sets them tighter. */
  track?: number
  /** Letters widened or narrowed, for designs that say so or were measured so. */
  stretch?: number
  /** Space before this cell when something precedes it in the row. */
  gap?: number
}
export type Row = {
  /** Cells side by side. A nested list is a stack. */
  cells: readonly (Cell | readonly Cell[])[]
  /** `spread` holds the first cell to the left end and the last to the right. */
  align?: 'left' | 'center' | 'spread'
  /** The row's own margins, when something else stands beside it. */
  left?: number
  right?: number
  /** How a stack's cells line up. */
  stack?: 'center' | 'right'
  arrow?: { side: 'left' | 'right'; size: number; y: number; gap?: number }
}
export type Border = { inset: number; width: number; color?: string; radius?: number }
export type Band = { y: number; height: number; color: string }

/** `side` is the margin at the ends; `slant` cuts the field's pole end, and half as much off the other. */
export type Plate = { color: string; inset: number; side?: number; radius?: number; slant?: number }
/** A panel past the right end, such as NO EXIT. */
export type End = { width: number; draw: (d: Drawing, x: number) => void }

export type Recipe = {
  height: number
  /** Stock lengths. A longer name gets a blank to suit. */
  widths?: readonly number[]
  minWidth?: number
  /** Clear space at each end. */
  pad: number
  radius?: number
  field: string
  /** Sheet showing round the field, for blades whose field stops short of the edge. */
  plate?: Plate
  ink: string
  face: Face
  /** Strips behind the lettering, cut to the inside of the border. */
  bands?: readonly Band[]
  borders?: readonly Border[]
  rows: readonly Row[]
  /** How the street type is written: St, St. or Street. Off leaves the name as typed. */
  types?: 'short' | 'stop' | 'full'
  /** Raised edges of an extruded blade, this far in from the top and bottom. */
  ribs?: number
  end?: (sign: Sign) => End | undefined
  art?: (d: Drawing, sign: Sign) => void
}

const types: [short: string, ...names: string[]][] = [
  ['St','Street'], ['Ave','Avenue','Av'], ['Rd','Road'], ['Blvd','Boulevard'], ['Dr','Drive'],
  ['Ln','Lane'], ['Ct','Court'], ['Pl','Place'], ['Cres','Crescent','Cr'], ['Way'], ['Hwy','Highway'],
  ['Pkwy','Parkway'], ['Sq','Square'], ['Terr','Terrace','Ter'], ['Mews'], ['Close'], ['Gate'],
  ['Trail','Tr'], ['Diversion'], ['Alley'], ['Walk'], ['Connector'], ['Frontage'],
]

/** "East Hastings Street" is `East Hastings` and `St`. A name that is only a type is left whole. */
export function split(name: string) {
  const words = name.normalize('NFC').trim().split(/\s+/)
  const last = words[words.length-1].replace(/\.$/,'').toLowerCase()
  const type = words.length > 1 && types.find(names => names.some(n => n.toLowerCase() === last))
  return type ? { street: words.slice(0,-1).join(' '), type: type[0], full: type[1] ?? type[0] }
    : { street: words.join(' '), type: '', full: '' }
}

function resolve(token: Token, sign: Sign, recipe: Recipe): string {
  if (token.startsWith('=')) return token.slice(1)
  if (/^(street|type)/.test(token)) {
    const name = (token.endsWith('2') ? sign.name2 ?? '' : sign.name).trim(), street = token.startsWith('street')
    if (!recipe.types) return street ? name : ''
    const parts = split(name)
    if (street) return parts.street
    if (recipe.types === 'full') return parts.full
    return recipe.types === 'stop' && parts.type && parts.type !== parts.full ? `${parts.type}.` : parts.type
  }
  if (token === 'first' || token === 'last') {
    const [,first,last = ''] = /^(.*?)(?:\s+(\S+))?$/.exec(sign.name.trim())!
    return token === 'first' ? first : last
  }
  return String(sign[token as 'name' | 'name2' | 'name3' | 'block' | 'district'] ?? '').trim()
}

const cut = (capital: number, alphabet: Record<string, [advance: number, outline: string]>, name: string) =>
  ({ capital, alphabet, name })
type Lettering = Outlined | (ReturnType<typeof label> & { stretch?: number })

export const alphabets = {
  'gothic-b': cut(highwayCapital,highway.b,'Highway Gothic'),
  'gothic-c': cut(highwayCapital,highway.c,'Highway Gothic'),
  'gothic-d': cut(highwayCapital,highway.d,'Highway Gothic'),
  'gothic-e': cut(highwayCapital,highway.e,'Highway Gothic'),
  'gothic-em': cut(highwayCapital,highway.em,'Highway Gothic'),
  'gothic-f': cut(highwayCapital,highway.f,'Highway Gothic'),
  'guide-narrow': cut(guideCapital,guide.narrow,'Guide'),
  'guide-middle': cut(guideCapital,guide.middle,'Guide'),
  'guide-wide': cut(guideCapital,guide.wide,'Guide'),
  'guide-extra': cut(guideCapital,guide.extra,'Guide'),
  sans: cut(plainCapital,plain.sans,'Arimo'),
  serif: cut(plainCapital,plain.serif,'Tinos'),
  'serif-narrow': cut(plainCapital,plain.narrow,'Tinos'),
}

export type Drawn = keyof typeof alphabets

/** Drawn letters with their own spacing. `undefined` when the alphabet lacks one of the characters. */
function outlines(text: string, face: keyof typeof alphabets, cap: number, track: number): Outlined | undefined {
  const { capital, alphabet, name } = alphabets[face], scale = cap/capital
  let width = 0
  const glyphs = []
  for (const ch of text.normalize('NFC')) {
    // Highway Gothic's apostrophe is its comma, raised.
    const quote = "'’".includes(ch), raised = quote && !alphabet["'"]
    const glyph = alphabet[raised ? ',' : quote ? "'" : ch]
    if (!glyph) return
    glyphs.push({ d: glyph[1], x: width, y: raised ? -capital*.78 : 0 })
    width += glyph[0]+track*capital
  }
  if (width) width -= track*capital
  return { kind: 'outlines', name, width: width*scale, cap, scale, glyphs }
}

function type(text: string, face: Family, cap: number, track: number) {
  const run = label(text,face,cap,track*capRatio[face])
  // The space after the last letter is not part of the word.
  return run.device ? run : { ...run, width: run.width-run.spacing }
}

export function lettering(text: string, face: Face, cap: number, track = 0, stretch = 1): Lettering {
  const drawn = face in alphabets
  const run: Lettering = drawn && outlines(text,face as keyof typeof alphabets,cap,track) ||
    type(text,!drawn ? face as Family : coverage(text.normalize('NFC'),'Overpass').missing ? 'Noto Sans' : 'Overpass',cap,track)
  return stretch === 1 ? run : { ...run, stretch, width: run.width*stretch }
}

function set(cell: Cell, sign: Sign, recipe: Recipe) {
  const typed = resolve(cell.text,sign,recipe), text = cell.commaAbove ? typed.replaceAll('\u0315','\u0313') : typed
  const upper = (word: string) => cell.caps === 'words' && /\d/.test(word) ? word : word.toLocaleUpperCase('en-CA')
  return { ...cell, run: lettering(cell.caps ? text.replace(/\S+/g,upper) : text,cell.face ?? recipe.face,cell.cap,cell.track,cell.stretch) }
}

function measureRow(row: Row, sign: Sign, recipe: Recipe) {
  let width = 0
  const columns = row.cells.map(entry => {
    const cells = ('text' in entry ? [entry] : entry).map(cell => set(cell,sign,recipe)).filter(c => c.run.width)
    const across = Math.max(0,...cells.map(c => c.run.width))
    if (!across) return { cells, x: width, across }
    const x = width ? width+(cells[0].gap ?? cells[0].cap*.45) : 0
    width = x+across
    return { cells, x, across }
  })
  const arrow = row.arrow ? row.arrow.size+(row.arrow.gap ?? row.arrow.size*.25) : 0
  return { row, columns, width, arrow }
}

/** The ministry's guide-sign arrow, `size` long, centred on y: blunt corners and a shaft that widens to its end. */
function arrow(d: Drawing, x: number, y: number, size: number, right: boolean, color: string) {
  const s = right ? size : -size
  const half: Point[] = [[.494,-.022],[.478,-.04],[-.095,-.437],[-.125,-.446],[-.155,-.432],[-.168,-.4],[-.104,-.116],[-.5,-.127]]
  const points = [...half,...half.map(([u,v]): Point => [u,-v]).reverse()]
  polygon(d,points.map(([u,v]) => [x+u*s,y+v*size]),color)
}

/** The field inside a plate: a rounded box, its ends slanted when the design asks. */
function field(d: Drawing, { inset, side = inset, radius = 0, slant = 0 }: Plate, w: number, h: number, color: string) {
  const corners: Point[] = [[side,inset],[w-side,inset],[w-side-slant/2,h-inset],[side+slant,h-inset]]
  if (!slant) return rect(d,side,inset,w-2*side,h-2*inset,radius,color)
  const along = ([x,y]: Point, [u,v]: Point, t: number): Point => [x+(u-x)*t,y+(v-y)*t]
  const points = corners.flatMap((corner, i) => {
    const before = corners[(i+3)%4], after = corners[(i+1)%4]
    const reach = (p: Point) => radius/Math.hypot(p[0]-corner[0],p[1]-corner[1])
    const start = along(corner,before,reach(before)), end = along(corner,after,reach(after))
    return Array.from({ length: 7 }, (_, n): Point => along(along(start,corner,n/6),along(corner,end,n/6),n/6))
  })
  polygon(d,points,color)
}

export function sign(recipe: Recipe, input: Sign): Drawing {
  const rows = recipe.rows.map(row => measureRow(row,input,recipe))
  const need = Math.max(...rows.map(r => r.width+r.arrow+(r.row.left ?? recipe.pad)+(r.row.right ?? recipe.pad)))
  const width = recipe.widths?.find(w => w >= need) ?? Math.max(recipe.minWidth ?? 0,need)
  const end = recipe.end?.(input)
  const d = drawing(width+(end?.width ?? 0),recipe.height,recipe.height/1000)
  panel(d,recipe.plate?.color ?? recipe.field,recipe.radius)
  if (recipe.plate) field(d,recipe.plate,width,recipe.height,recipe.field)
  for (const y of recipe.ribs ? [recipe.ribs,recipe.height-recipe.ribs] : []) {
    rect(d,0,y-.6,d.width,1.2,0,'rgba(0,0,0,.22)')
    rect(d,0,y+.6,d.width,1,0,'rgba(255,255,255,.18)')
  }
  const inside = recipe.borders?.at(-1)?.inset ?? 0
  for (const { y, height, color } of recipe.bands ?? []) rect(d,inside,y,width-2*inside,height,0,color)
  for (const b of recipe.borders ?? []) {
    // Insets run to the outer edge of the line; the pen follows its middle.
    const at = b.inset+b.width/2
    rect(d,at,at,width-2*at,recipe.height-2*at,b.radius ?? Math.max(0,(recipe.radius ?? 0)-at),b.color ?? recipe.ink,b.width)
  }
  for (const { row, columns, width: across, arrow: side } of rows) {
    const from = row.left ?? recipe.pad, free = width-from-(row.right ?? recipe.pad)-side
    const left = from+(row.arrow?.side === 'left' ? side : 0)
    const start = left+(row.align && row.align !== 'center' ? 0 : (free-across)/2)
    columns.forEach(({ cells, x, across: wide }, i) => {
      // Spare length opens up before the last column.
      const at = start+x+(row.align === 'spread' && i && i === columns.length-1 ? free-across : 0)
      for (const { run, y, color } of cells) {
        if (row.stack === 'right') put(d,run,at+wide,y,color ?? recipe.ink,'right')
        else put(d,run,at+wide/2,y,color ?? recipe.ink,'center')
      }
    })
    if (row.arrow) {
      const { side: end, size, y } = row.arrow
      arrow(d,end === 'left' ? recipe.pad+size/2 : width-recipe.pad-size/2,y,size,end === 'right',recipe.ink)
    }
  }
  end?.draw(d,width)
  recipe.art?.(d,input)
  return d
}

/** A renderer for the style table. */
export const styled = (recipe: Recipe) => (input: Sign) => sign(recipe,input)

/** Two blades on one post, or a strip under a blade: `lower` hangs `gap` below, from the same left edge. */
export function hung(upper: Drawing, lower: Drawing, gap = 0): Drawing {
  const down = upper.height+gap
  return {
    ...upper, width: Math.max(upper.width,lower.width), height: down+lower.height,
    outline: [...upper.outline,...lower.outline.map(points => points.map(([x,y]): Point => [x,y+down]))],
    items: [...upper.items,...lower.items.map(item => ({ ...item, y: item.y+down }))],
  }
}

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { findRoadSign, gapReasons, measureRoadSign, roadFields, roadSections, roadSignSVG, roadSymbols } from '../src/roads.ts'
import { outlineOf, roadBlanks } from '../src/roadBlanks.ts'
import { parts } from '../src/roadParts.ts'
import { symbols } from '../src/roadSymbols.ts'

const all = roadSections.flatMap(s => s.signs), number = id => id.replace(/ \(\d+\)$/,'')

describe('British Columbia road signs', () => {
  it('draws every sign, once each, at its size', () => {
    expect(new Set(all.map(s => s.id)).size).toBe(all.length)
    expect(all.length).toBeGreaterThan(1200)
    for (const sign of all) {
      const drawn = roadSignSVG(sign), { width, height } = measureRoadSign(sign)
      expect(drawn,sign.id).not.toMatch(/NaN|undefined|Infinity/)
      expect(sign.title && sign.items.length,sign.id).toBeTruthy()
      expect(width*1000,sign.id).toBeCloseTo(sign.width,3)
      expect(height*1000,sign.id).toBeCloseTo(sign.height,3)
    }
  })

  it('takes new wording in every field, in the middle of the old', () => {
    const fillable = all.filter(s => roadFields(s).length)
    expect(fillable.length).toBeGreaterThan(80)
    for (const sign of fillable) {
      const fields = roadFields(sign)
      expect(new Set(fields.map(f => f.key)).size,sign.id).toBe(fields.length)
      for (const { key, example } of fields) {
        expect(roadSignSVG(sign,{ [key]: example === '7' ? '3' : '7' }),`${sign.id} ${key}`).not.toBe(roadSignSVG(sign))
        expect(roadSignSVG(sign,{ [key]: ' ' })).toBe(roadSignSVG(sign))
        expect(roadSignSVG(sign,{ [key]: example })).toBe(roadSignSVG(sign))
      }
    }
    const [{ key }] = roadFields(fillable[0])
    expect(() => roadSignSVG(fillable[0],{ [key]: '漢' })).toThrow(/cannot be lettered/)
  })

  it('makes every sign from the same few blanks', () => {
    const used = new Set(all.flatMap(s => [s.blank,...s.items.flatMap(i => 'blank' in i ? [i.blank] : [])]))
    expect([...used].sort()).toEqual(Object.keys(roadBlanks).sort())
    // A border keeps its distance from the edge all the way round, corners included.
    for (const [name, blank] of Object.entries(roadBlanks)) if (blank.shape === 'plate' || blank.shape === 'diamond') {
      const inset = blank.edge ?? blank.line?.[0] ?? 0
      if (inset >= blank.radius) continue
      const edge = outlineOf(blank,900,900), border = outlineOf(blank,900,900,inset)
      for (const [i, [x,y]] of border.entries()) expect(Math.hypot(x-edge[i][0],y-edge[i][1]),name).toBeCloseTo(inset,6)
    }
  })

  it('names what signs share and draws it once', () => {
    const showing = all.filter(s => s.items.some(i => 'sign' in i))
    expect(showing.length).toBeGreaterThan(40)
    for (const s of showing) for (const i of s.items) if ('sign' in i) expect(findRoadSign(i.sign)?.id,s.id).toBe(i.sign)
    // The school sign on the overhead sign is the school sign.
    const paths = id => [...roadSignSVG(findRoadSign(id)).matchAll(/ d="([^"]+)"/g)].map(m => m[1])
    const figures = symbols[roadSymbols(findRoadSign('PS-001'))[0].name].d
    expect(paths('PS-001')).toContain(figures)
    expect(paths('PS-001-xxx')).toContain(figures)
    expect(new Set(all.flatMap(s => s.items.flatMap(i => 'p' in i ? [i.p] : [])))).toEqual(new Set(Object.keys(parts)))
    expect(all.flatMap(s => s.items.filter(i => 'd' in i)).length).toBeLessThan(25)
  })

  it('letters a sign in one face, or few, that never run together', () => {
    const lettered = all.map(s => ({ id: s.id, lines: s.items.filter(i => 'f' in i) })).filter(s => s.lines.length)
    const faces = s => new Set(s.lines.map(l => l.f)).size
    expect(lettered.filter(s => faces(s) === 1).length/lettered.length).toBeGreaterThan(.8)
    for (const s of lettered) for (const l of s.lines) expect(l.tr ?? 0,`${s.id} ${l.t}`).toBeGreaterThanOrEqual(-.13)
  })

  it('stands every pictogram on its sign, and the school children in the middle of theirs', () => {
    for (const s of all) for (const i of s.items) if ('s' in i) {
      const { width, height } = symbols[i.s], h = i.at[2], w = h*width/height, a = (i.turn ?? 0)*Math.PI/180
      const across = Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a)), up = Math.abs(w*Math.sin(a))+Math.abs(h*Math.cos(a))
      expect(i.at[0]-across/2,`${s.id} ${i.s}`).toBeGreaterThan(0)
      expect(i.at[0]+across/2,`${s.id} ${i.s}`).toBeLessThan(s.width)
      expect(i.at[1]-up/2,`${s.id} ${i.s}`).toBeGreaterThan(0)
      expect(i.at[1]+up/2,`${s.id} ${i.s}`).toBeLessThan(s.height)
    }
    const school = findRoadSign('PS-001')
    expect(Math.abs(school.items.find(i => i.s === 'children').at[0]/school.width-.5)).toBeLessThan(.02)
  })

  it('lays a slash over what it forbids, with a gap beside it', () => {
    const forbidding = all.filter(s => s.items.some(i => 'no' in i))
    expect(forbidding.length).toBeGreaterThan(40)
    for (const s of forbidding) {
      const at = s.items.findIndex(i => 'no' in i), [x,y,r] = s.items[at].no
      // Only what stands clear of the ring may be drawn after it.
      for (const i of s.items.slice(at+1)) if ('s' in i) expect(Math.hypot(i.at[0]-x,i.at[1]-y),`${s.id} ${i.s}`).toBeGreaterThan(r)
    }
    const sign = findRoadSign('R-112-2'), without = { ...sign, items: sign.items.filter(i => !('no' in i)) }
    const whites = s => roadSignSVG(s).split('#ffffff').length
    expect(whites(sign)).toBe(whites(without)+2)
  })

  it('dashes the boxes where a sign takes its own shield, and slants what is slanted', () => {
    const boxes = findRoadSign('G-007-4').items.filter(i => 'box' in i)
    expect(boxes.length).toBe(3)
    const plain = { ...findRoadSign('G-007-4'), items: findRoadSign('G-007-4').items.map(({ dash, ...i }) => i) }
    expect(roadSignSVG(findRoadSign('G-007-4')).length).toBeGreaterThan(roadSignSVG(plain).length+1000)
    const sign = findRoadSign('B-R-112'), upright = { ...sign, items: sign.items.map(({ slant, ...i }) => i) }
    expect(roadSignSVG(sign)).not.toBe(roadSignSVG(upright))
  })

  it('finds a sign by its number or by the number of one of its sizes', () => {
    expect(findRoadSign('R-001-u').items.some(i => i.t === 'STOP')).toBe(true)
    const [code] = all.flatMap(s => s.sizes.map(([c]) => c)).filter(c => !all.some(s => s.id === c))
    expect(findRoadSign(code).sizes.map(([c]) => c)).toContain(code)
    expect(findRoadSign('nothing')).toBeUndefined()
  })

  it('lists what is missing with a reason, and never a sign that is drawn', () => {
    const drawn = new Set(all.map(s => number(s.id))), gaps = roadSections.flatMap(s => s.gaps)
    for (const { reason, signs } of gaps) {
      expect(gapReasons[reason]).toBeTruthy()
      for (const [id] of signs) expect(drawn.has(id),id).toBe(false)
    }
  })

  it('says where each pictogram comes from', () => {
    const used = new Set(all.flatMap(s => roadSymbols(s).map(({ name }) => name)))
    expect([...used].sort()).toEqual(Object.keys(symbols).sort())
    for (const { from } of Object.values(symbols)) expect(from).toMatch(/^(Hand after )?(Standard Highway Signs|2012 Supplement|drawn for this library)/)
  })

  it('records an overlap and a place in the catalogue for each', () => {
    const places = JSON.parse(readFileSync('references/roads.json','utf8'))
    expect(Object.keys(places).sort()).toEqual(all.map(s => s.id).sort())
    for (const s of all) expect(s.overlap,s.id).toBeGreaterThan(.15)
  })
})

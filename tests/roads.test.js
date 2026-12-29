import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { findRoadSign, gapReasons, measureRoadSign, roadFields, roadSections, roadSignSVG, roadSymbols } from '../src/roads.ts'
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
        expect(roadSignSVG(sign,{ [key]: '7' }),`${sign.id} ${key}`).not.toBe(roadSignSVG(sign))
        expect(roadSignSVG(sign,{ [key]: ' ' })).toBe(roadSignSVG(sign))
        expect(roadSignSVG(sign,{ [key]: example })).toBe(roadSignSVG(sign))
      }
    }
    const [{ key }] = roadFields(fillable[0])
    expect(() => roadSignSVG(fillable[0],{ [key]: '漢' })).toThrow(/cannot be lettered/)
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
    for (const { from } of Object.values(symbols)) expect(from).toMatch(/^(Standard Highway Signs|2012 Supplement|drawn for this library)/)
  })

  it('records an overlap and a place in the catalogue for each', () => {
    const places = JSON.parse(readFileSync('references/roads.json','utf8'))
    expect(Object.keys(places).sort()).toEqual(all.map(s => s.id).sort())
    for (const s of all) expect(s.overlap,s.id).toBeGreaterThan(.2)
  })
})

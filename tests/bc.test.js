import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { britishColumbia, formatFor, formatPeriod, inOrder, letteringFor, measure, sectionsFor, styleFor, styles, toSVG } from '../src/index.ts'
import * as only from '../src/british-columbia.ts'
import { lettering, sign as draw } from '../src/kit.ts'
import { capital, guide } from '../src/guide.ts'
import { highway } from '../src/highway.ts'

const { formats, families, gaps } = britishColumbia
const size = (id, sign) => { const { width, height } = measure(id,sign); return [Math.round(width*1e3),Math.round(height*1e3)] }

describe('the British Columbia catalogue', () => {
  it('only lists designs the renderer knows, once each, with a family, sources and an example', () => {
    expect(new Set(formats.map(f => f.id)).size).toBe(formats.length)
    for (const f of [...formats,...gaps]) expect(families.map(x => x.id),f.id).toContain(f.family)
    for (const f of formats) {
      expect(styles[f.id],f.id).toBeTypeOf('function')
      expect(f.references.length,f.id).toBeGreaterThan(0)
      expect(f.references.every(r => /^https:\/\//.test(r.url)),f.id).toBe(true)
      expect(f.limitations && f.examples.length,f.id).toBeTruthy()
    }
    const ids = formats.map(f => f.id)
    for (const gap of gaps) expect(ids).not.toContain(gap.id)
  })

  it('draws the same from the entry that carries British Columbia alone', () => {
    expect(only.britishColumbia).toBe(britishColumbia)
    for (const f of formats) for (const sign of f.examples) expect(only.toSVG(f.id,sign),f.id).toBe(toSVG(f.id,sign))
  })

  it('carries the overlap scores the docs list', () => {
    const table = readFileSync(new URL('../docs/british-columbia.md',import.meta.url),'utf8')
    const rows = [...table.matchAll(/^\| `([\w-]+)` \| \w+ \| ([\d.]+) \| ([\d.]+) \|/gm)]
    expect(rows.map(([,id,overlap,letters]) => [id,+overlap,+letters]).sort())
      .toEqual(formats.filter(f => f.match).map(f => [f.id,f.match.overlap,f.match.letters]).sort())
  })

  it('shows every field a design offers', () => {
    for (const f of formats) for (const { key } of f.fields) {
      const sign = { ...f.examples[0], [key]: 'Zed' }
      expect(toSVG(f.id,sign),`${f.id} ${key}`).not.toBe(toSVG(f.id,{ ...sign, [key]: undefined }))
    }
  })

  it('groups by family, puts dated designs first and hides gaps while searching', () => {
    expect(sectionsFor(britishColumbia).flatMap(s => s.formats)).toHaveLength(formats.length)
    expect(sectionsFor(britishColumbia,{ family: 'island' }).map(s => s.id)).toEqual(['island'])
    const [found] = sectionsFor(britishColumbia,{ query: 'Kelowna arrow' })
    expect(found.formats.map(f => f.id)).toEqual(['kelowna-oversize'])
    expect(found.gaps).toEqual([])
    expect(inOrder(formats)[0].period).toEqual([1955,1955])
    expect([[2018,null],[1955,1955],[1980,1990]].map(formatPeriod)).toEqual(['2018–','1955','1980–1990'])
    expect(formatFor(britishColumbia,'kamloops').place).toBe('Kamloops')
  })

  it('finds places by name and keeps them in Canada', () => {
    expect(styleFor({ city: 'Kelowna' })).toBe('kelowna')
    expect(styleFor({ city: 'Vancouver', country: 'CA' })).toBe('vancouver')
    expect(styleFor({ city: 'Vancouver', country: 'US' })).toBeUndefined()
    expect(styleFor({ city: 'Surrey', country: 'GB' })).toBeUndefined()
  })
})

describe('published sizes', () => {
  it('uses the printed heights', () => {
    const heights = { 'bc-ministry': 152, 'bc-ministry-overhead': 300, 'bc-ministry-directions': 450, 'bc-ministry-ahead': 405,
      'bc-ministry-ahead-directions': 610, 'bc-structure': 300, 'bc-river': 300, kelowna: 150, 'kelowna-oversize': 230,
      'kelowna-advance': 300, 'kelowna-overhead': 380, nanaimo: 200, 'nanaimo-overhead': 300, 'view-royal': 152, 'view-royal-private': 229 }
    for (const [id,height] of Object.entries(heights)) expect(size(id,formatFor(britishColumbia,id).examples[0])[1],id).toBe(height)
  })
  it('uses the 1955 blanks, and the next stock length in Nanaimo', () => {
    expect(size('bc-town-1955',{ name: 'Yale' })).toEqual([914,457])
    expect(size('bc-creek-1955',{ name: 'Moose Creek' })).toEqual([610,203])
    for (const name of ['Fry St','Bowen Road','Commercial Street']) {
      expect([900,1200,1500,1800,2100]).toContain(size('nanaimo-overhead',{ name })[0])
    }
  })
  it('lengthens a blade for a long name and keeps a short one at the least length', () => {
    expect(size('kelowna',{ name: 'Elm Street' })[0]).toBe(600)
    expect(size('kelowna',{ name: 'Old Vernon Road', block: 2900 })[0]).toBeGreaterThan(900)
  })
})

describe('names', () => {
  it('never capitalises or re-spells a name in another language', () => {
    const name = 'šxʷməθkʷəy̓əmasəm'
    expect(toSVG('vancouver-pair',{ name: `${name} Street`, name2: 'Musqueamview Street' })).toContain(`>${name.normalize('NFC')}<`)
    const svg = toSVG('ucluelet',{ name: 'Peninsula Road', name2: 'y̓učkw̓anim t̓ašii' })
    expect(svg).toContain('y̓učkw̓anim t̓ašii'.normalize('NFC'))
    expect(svg).toContain('>PENINSULA<')
  })
  it('sets the comma over its letter on the Okanagan campus, as the sign does', () => {
    const svg = toSVG('ubc-okanagan',{ name: 'Alumni Avenue', name2: 'np̕aƛ̕mqsts' })
    expect(svg).toContain('\u0313')
    expect(svg).not.toContain('\u0315')
  })
  it('draws only what is given', () => {
    expect(measure('vancouver-pair',{ name: 'Trutch Street' }).outline).toHaveLength(1)
    expect(measure('surrey',{ name: '152 Street' }).outline).toHaveLength(1)
    expect(size('view-royal',{ name: 'Barker Road', district: 'No Exit' })[0]-size('view-royal',{ name: 'Barker Road' })[0]).toBe(184)
  })
  it('puts the block above the street type in Kamloops alone', () => {
    const heights = id => {
      const items = styles[id]({ name: 'Elm Street', block: 200 }).items.filter(i => i.kind === 'path' && i.lettering)
      return items.map(i => i.y)
    }
    expect(heights('kamloops').at(-1)).toBeGreaterThan(heights('kamloops').at(-3))
    expect(heights('richmond-bc').at(-1)).toBeGreaterThan(heights('richmond-bc').at(3))
    expect(toSVG('kamloops',{ name: '3rd Avenue' })).not.toBe(toSVG('kamloops',{ name: '3RD Avenue' }))
  })
})

describe('the kit', () => {
  const recipe = { height: 100, pad: 10, field: '#000000', ink: '#ffffff', face: 'guide-wide', rows: [{ cells: [{ text: 'name', cap: 50, y: 75 }] }] }
  it('carries the drawn alphabets complete, in every cut', () => {
    const needed = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .-&'
    for (const cut of [...Object.values(guide),...Object.values(highway)]) for (const ch of needed) {
      if (ch !== '&' || cut['&']) expect(cut[ch]?.[0],ch).toBeGreaterThan(0)
    }
    expect(capital).toBe(100)
  })
  it('adds space between letters but not after the last, and stretches the whole word', () => {
    for (const face of ['guide-wide','gothic-c','Overpass']) {
      const plain = lettering('Main',face,100), spaced = lettering('Main',face,100,.1)
      expect(spaced.width-plain.width,face).toBeCloseTo(30,3)
      expect(lettering('Main',face,100,0,.8).width,face).toBeCloseTo(plain.width*.8,6)
    }
    expect(toSVG('surrey',{ name: '152 Street' })).toMatch(/scale\([\d.]+ 1\)/)
  })
  it('falls back to a bundled face for letters the drawn alphabet lacks', () => {
    expect(letteringFor('kelowna',{ name: 'Élan Road' }).join()).toContain('Overpass')
    expect(letteringFor('kelowna',{ name: 'y̓učkw̓anim Road' }).join()).toContain('Noto Sans')
  })
  it('spreads a row, and lets it keep its own margins', () => {
    const at = row => draw({ ...recipe, minWidth: 900, rows: [{ ...row, cells: [{ text: 'first', cap: 50, y: 75 },{ text: 'last', cap: 50, y: 75 }] }] },
      { name: 'Hill Hill' }).items.filter(i => i.kind === 'path').map(i => i.x)
    const spread = at({ align: 'spread' }), left = at({ align: 'left', left: 100 })
    expect(spread[0]).toBeCloseTo(10)
    expect(left[0]).toBeCloseTo(100)
    expect(spread[4]-spread[0]).toBeGreaterThan(left[4]-left[0])
  })
})

it('compares only signs the catalogue holds, and says where each picture came from', () => {
  const references = JSON.parse(readFileSync(new URL('../references/bc.json',import.meta.url),'utf8'))
  for (const { id, source } of references) {
    expect(formatFor(britishColumbia,id),id).toBeDefined()
    expect(source,id).toMatch(/page \d+|^https:/)
  }
})

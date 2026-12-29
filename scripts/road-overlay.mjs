// Lay every road sign over its picture in the ministry's catalogue and measure the overlap.
//
//   npm run build && node scripts/road-overlay.mjs [--json file] [--sheet] [section or number ...]
//
// The catalogue belongs to the Province, so it is not committed. Its files are fetched into .cache/roads/ and their
// pages drawn with pdftoppm (poppler). references/roads.json says where each picture stands: page, then left, top,
// width and height in pixels at 200 to the inch.
//
// Ink is whatever is not the picture's commonest colour. The overlap is the ink both sides share, in the same colour,
// over all the ink on either; nothing is moved first. A field shown hollow in the catalogue is drawn solid here and
// counts against the drawing. --sheet writes .pictures/roads/<section>.png with each pair side by side.
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'
import { chromium } from 'playwright'
import { roadSections, roadSignSVG } from '../dist/roads.js'

const run = promisify(execFile), cache = '.cache/roads'
const places = JSON.parse(readFileSync('references/roads.json','utf8'))
const args = process.argv.slice(2), sheet = args.includes('--sheet')
const at = args.indexOf('--json'), out = at < 0 ? undefined : args[at+1]
const only = args.filter((a, i) => !a.startsWith('--') && (at < 0 || i !== at+1))
mkdirSync(cache,{recursive:true})

const pages = new Map()
for (const { id, url, signs } of roadSections) for (const sign of signs) {
  if (only.length && !only.includes(id) && !only.includes(sign.id)) continue
  const key = `${id}-${sign.page}`
  if (!pages.has(key)) pages.set(key,{ id, url, page: sign.page, signs: [] })
  pages.get(key).signs.push(sign)
}
const files = new Map([...pages.values()].map(p => [p.id,p.url]))
await Promise.all([...files].map(async ([id, url]) => {
  const file = `${cache}/${id}.pdf`
  if (existsSync(file)) return
  const answer = await fetch(url)
  if (!answer.ok) throw Error(`${url}: ${answer.status}`)
  writeFileSync(file,Buffer.from(await answer.arrayBuffer()))
}))

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || chromium.executablePath() })
const scores = {}, pairs = {}
try {
  const queue = [...pages.values()]
  await Promise.all(Array.from({ length: 4 }, async () => {
    const tab = await (await browser.newContext()).newPage()
    for (let work; (work = queue.shift());) {
      const { id, page, signs } = work, image = `${cache}/${id}-${page}`
      if (!existsSync(`${image}.png`)) {
        await run('pdftoppm',['-r','200','-f',page,'-l',page,'-png','-singlefile',`${cache}/${id}.pdf`,image].map(String))
      }
      const found = await tab.evaluate(measure,{ sheet, picture: `data:image/png;base64,${readFileSync(`${image}.png`).toString('base64')}`,
        signs: signs.map(s => ({ id: s.id, box: places[s.id], drawing: roadSignSVG(s) })) })
      for (const f of found) {
        scores[f.id] = f.overlap
        if (sheet) (pairs[id] ??= []).push(f)
      }
    }
  }))
  if (sheet) {
    mkdirSync('.pictures/roads',{recursive:true})
    const tab = await browser.newPage({ viewport: { width: 1800, height: 900 } })
    for (const [id, list] of Object.entries(pairs)) {
      await tab.setContent(`<body style="margin:0;background:#9ab;font:10px sans-serif">${list.map(f => `<div style="display:inline-block;width:216px;margin:3px"><img style="width:106px;height:106px;object-fit:contain" src="${f.theirs}"> <img style="width:106px;height:106px;object-fit:contain" src="${f.ours}"><br>${f.id} ${f.overlap.toFixed(2)}</div>`).join('')}`)
      await tab.screenshot({ path: `.pictures/roads/${id}.png`, fullPage: true })
    }
  }
} finally {
  await browser.close()
}
if (out) writeFileSync(out,JSON.stringify(scores))
console.log('| Section | Signs | Lowest tenth | Median | Highest tenth |\n| --- | --- | --- | --- | --- |')
const line = (label, list) => {
  const s = list.filter(x => x !== undefined).sort((a,b) => a-b), q = f => s[Math.round(f*(s.length-1))].toFixed(2)
  if (s.length) console.log(`| ${label} | ${s.length} | ${q(.1)} | ${q(.5)} | ${q(.9)} |`)
}
for (const { label, signs } of roadSections) line(label,signs.map(s => scores[s.id]))
line('All',Object.values(scores))
const moved = roadSections.flatMap(s => s.signs).filter(s => s.id in scores && Math.abs(scores[s.id]-(s.overlap ?? 0)) > .02)
if (moved.length) console.log(`${moved.length} differ from the overlap recorded with the sign: ${moved.map(s => s.id).join(', ')}`)

async function measure({ picture, signs, sheet }) {
  const load = async src => { const i = new Image(); i.src = src; await i.decode(); return i }
  const whole = await load(picture), results = []
  for (const { id, box: [left,top,w,h], drawing } of signs) {
    const mine = await load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(drawing))
    const see = (...place) => {
      const c = document.createElement('canvas')
      c.width = w; c.height = h
      const ctx = c.getContext('2d',{ willReadFrequently: true })
      ctx.fillStyle = '#fff'
      ctx.fillRect(0,0,w,h)
      ctx.drawImage(...place)
      return [ctx.getImageData(0,0,w,h).data,c]
    }
    const [a,theirs] = see(whole,left,top,w,h,0,0,w,h), [b,ours] = see(mine,0,0,w,h), count = new Map()
    for (let i = 0; i < a.length; i += 4) {
      const bin = (a[i]>>5)*64+(a[i+1]>>5)*8+(a[i+2]>>5)
      count.set(bin,(count.get(bin) ?? 0)+1)
    }
    const [[bin]] = [...count].sort((x,y) => y[1]-x[1]), ground = [bin>>6,(bin>>3)&7,bin&7].map(v => v*32+16)
    const off = (data, i, r, g, b) => Math.abs(data[i]-r)+Math.abs(data[i+1]-g)+Math.abs(data[i+2]-b)
    let both = 0, any = 0
    for (let i = 0; i < a.length; i += 4) {
      const x = off(a,i,...ground) > 150, y = off(b,i,...ground) > 150
      if (x || y) any++
      if (x && y && off(a,i,b[i],b[i+1],b[i+2]) < 190) both++
    }
    results.push({ id, overlap: any ? both/any : 1, ...sheet && { theirs: theirs.toDataURL(), ours: ours.toDataURL() } })
  }
  return results
}

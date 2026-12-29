// Lay each drawing over the picture it was made from and measure the overlap.
//
//   npm run build && node scripts/overlay.mjs [--boxes] [id ...]
//
// --boxes also lists where every letter stands on each side, in millimetres.
//
// references/bc.json lists the pictures. They belong to their publishers, so they are read from
// .cache/references/ and not committed; each entry says where its picture comes from. The four
// corners are straightened to the drawing's own rectangle, both sides are reduced to ink and
// ground, and the overlap is the shared ink over all the ink (1 is identical). `letters` scores each
// letter after moving, never resizing, it onto its counterpart, which separates shape from spacing. `no counterpart`
// counts pieces only on their side and only on ours: leader arrows and bolts, or a letter that failed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { needed, svg } from '../dist/drawing.js'
import { styles } from '../dist/index.js'

const references = JSON.parse(readFileSync('references/bc.json','utf8'))
const boxes = process.argv.includes('--boxes')
const only = process.argv.slice(2).filter(a => a !== '--boxes'), found = []
for (const r of references) {
  if (only.length && !only.includes(r.id)) continue
  if (existsSync(`.cache/references/${r.file}`)) found.push(r)
  else console.log(`${r.id}: no .cache/references/${r.file}, see ${r.source}`)
}
mkdirSync('.pictures/overlay',{recursive:true})
const url = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || chromium.executablePath() })
const results = []
try {
  const page = await browser.newPage()
  for (const r of found) {
    const d = styles[r.id](r.sign)
    const faces = needed(d).map(f => `@font-face{font-family:"${f.family}";font-weight:${f.weight};src:url(${url(`fonts/${f.file}`,'font/woff2')})}`).join('')
    const drawing = svg(d).replace('>',`><style>${faces}</style>`)
    const score = await page.evaluate(measure,{ ...r, drawing, ratio: d.width/d.height,
      picture: url(`.cache/references/${r.file}`,r.file.endsWith('.png') ? 'image/png' : 'image/jpeg') })
    writeFileSync(`.pictures/overlay/${r.name ?? r.id}.png`,Buffer.from(score.image.split(',')[1],'base64'))
    delete score.image
    if (process.env.JSON_BOXES) writeFileSync(`.pictures/overlay/${r.name ?? r.id}.json`,JSON.stringify(score.theirs))
    if (boxes) {
      const mm = d.height*d.unit*1000
      const list = side => side.map(b => b.map(v => (v*mm).toFixed(1).padStart(7)).join('')).join('\n')
      console.log(`${r.id}\ntheirs: left, right, top, bottom\n${list(score.theirs)}\nours\n${list(score.ours)}`)
    }
    delete score.theirs; delete score.ours
    results.push({ name: r.name ?? r.id, ...score })
  }
} finally { await browser.close() }
console.table(results)

/** Runs in the page. */
async function measure({ drawing, picture, corners, ratio, ink, ground, drawn = [ink, ground], aspect, outlined, skip = [] }) {
  const load = async src => { const i = new Image(); i.src = src; await i.decode(); return i }
  const W = 1400, photo = await load(picture)
  const at = corners ?? [[0,0],[photo.width,0],[photo.width,photo.height],[0,photo.height]]
  const side = (a, b) => Math.hypot(at[a][0]-at[b][0],at[a][1]-at[b][1])
  const refRatio = aspect ?? (side(0,1)+side(3,2))/(side(1,2)+side(0,3))
  const H = Math.round(W/refRatio)
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
  const pixels = c => c.getContext('2d',{ willReadFrequently: true }).getImageData(0,0,c.width,c.height)

  // The projection taking the unit square to the four corners.
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = at
  const sx = x0-x1+x2-x3, sy = y0-y1+y2-y3, dx1 = x1-x2, dx2 = x3-x2, dy1 = y1-y2, dy2 = y3-y2
  const det = dx1*dy2-dx2*dy1, g = (sx*dy2-dx2*sy)/det, h = (dx1*sy-sx*dy1)/det
  const a = x1-x0+g*x1, b = x3-x0+h*x3, e = y1-y0+g*y1, f = y3-y0+h*y3
  const flat = canvas(photo.width,photo.height)
  flat.getContext('2d').drawImage(photo,0,0)
  const from = pixels(flat).data, colours = new Uint8ClampedArray(W*H*4)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = (i+.5)/W, v = (j+.5)/H, w = g*u+h*v+1
    const x = Math.min(Math.max((a*u+b*v+x0)/w-.5,0),photo.width-1.001), y = Math.min(Math.max((e*u+f*v+y0)/w-.5,0),photo.height-1.001)
    const X = Math.floor(x), Y = Math.floor(y), s = x-X, t = y-Y
    for (let c = 0; c < 4; c++) {
      const p = (m, n) => from[((Y+n)*photo.width+X+m)*4+c]
      colours[(j*W+i)*4+c] = (p(0,0)*(1-s)+p(1,0)*s)*(1-t)+(p(0,1)*(1-s)+p(1,1)*s)*t
    }
  }

  // Ink is whatever lies nearer the ink colour than the ground colour.
  const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16))
  const mask = (data, inkHex, groundHex) => {
    const one = rgb(inkHex), two = rgb(groundHex), axis = one.map((v,i) => v-two[i])
    const length = axis.reduce((sum,v) => sum+v*v,0), out = new Uint8Array(W*H)
    for (let i = 0; i < out.length; i++) {
      out[i] = axis.reduce((sum,v,c) => sum+v*(data[i*4+c]-two[c]),0)/length > .5 ? 1 : 0
    }
    return out
  }
  const regions = (data, value) => {
    const seen = new Int32Array(W*H), list = []
    for (let start = 0; start < seen.length; start++) {
      if (seen[start] || data[start] !== value) continue
      const id = list.length+1, stack = [start], region = { id, size: 0, left: W, right: 0, top: H, bottom: 0 }
      seen[start] = id
      while (stack.length) {
        const p = stack.pop(), x = p%W, y = (p-x)/W
        region.size++
        region.left = Math.min(region.left,x); region.right = Math.max(region.right,x)
        region.top = Math.min(region.top,y); region.bottom = Math.max(region.bottom,y)
        for (const [q,ok] of [[p-1,x>0],[p+1,x<W-1],[p-W,y>0],[p+W,y<H-1]]) {
          if (ok && !seen[q] && data[q] === value) { seen[q] = id; stack.push(q) }
        }
      }
      list.push(region)
    }
    return { seen, list }
  }
  let theirs = mask(colours,ink,ground)
  if (outlined) {
    // The catalogue draws letters as hairlines. A line is thin; what one line encloses is a letter,
    // and what a second line encloses inside that is a counter.
    const lines = theirs, { seen, list } = regions(lines,0)
    const depth = new Int8Array(list.length+1).fill(-1)
    const near = list.map(() => new Set())
    const reach = Math.ceil(W/160)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = y*W+x
      if (!seen[p]) continue
      for (const step of [1,W]) for (let n = 1; n <= reach; n++) {
        const q = p+step*n
        if (q >= W*H || (step === 1 && x+n >= W)) break
        if (seen[q]) { if (seen[q] !== seen[p]) { near[seen[p]-1].add(seen[q]); near[seen[q]-1].add(seen[p]) } break }
      }
    }
    const largest = list.reduce((m,r) => r.size > m.size ? r : m)
    depth[largest.id] = 0
    for (const queue = [largest.id]; queue.length;) {
      const id = queue.shift()
      for (const next of near[id-1]) if (depth[next] < 0) { depth[next] = depth[id]+1; queue.push(next) }
    }
    const solid = regions(lines,1), thick = new Set(solid.list.filter(r => r.size > (r.right-r.left+r.bottom-r.top)*reach*1.2).map(r => r.id))
    theirs = Uint8Array.from(lines,(line,p) => line ? (thick.has(solid.seen[p]) || solid.list[solid.seen[p]-1].size ? 1 : 0) : depth[seen[p]] === 1 ? 1 : 0)
  }

  const own = canvas(W,H), pen = own.getContext('2d',{ willReadFrequently: true })
  // Same height on both sides, centred: a difference in length then shows as one.
  const width = H*ratio
  const sized = drawing.replace(/width="[\d.]+" height="[\d.]+"/,`width="${width}" height="${H}"`)
  pen.drawImage(await load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sized)),(W-width)/2,0,width,H)
  // The paper showing past a rounded corner is not part of the sign.
  const plate = pixels(own).data, rim = Math.ceil(W/300)
  const outside = (x, y) => plate[(y*W+x)*4+3] < 128
  pen.globalCompositeOperation = 'destination-over'
  pen.fillStyle = drawn[1]
  pen.fillRect(0,0,W,H)
  const ours = mask(pixels(own).data,...drawn)
  const hidden = skip.map(([l,t,r,b]) => [l*W,t*H,r*W,b*H])
  const margin = (W-width)/2, near = Math.max(margin,0)
  // The artwork's corner is found on our plate, slid to its edge and looked up a little further out,
  // because the artwork's own radius can be the larger one.
  const slide = x => x < W/2 ? Math.max(x+margin-rim,near+2) : Math.min(x-margin+rim,W-near-3)
  const corner = (x, y) => outside(Math.round(slide(x)),Math.min(Math.max(y < H/2 ? y-rim : y+rim,2),H-3))
  const visible = p => { const x = p%W, y = (p-x)/W; return !corner(x,y) && !hidden.some(([l,t,r,b]) => x >= l && x < r && y >= t && y < b) }
  let both = 0, either = 0
  const result = canvas(W,H*3+20), paint = result.getContext('2d'), difference = paint.createImageData(W,H)
  for (let p = 0; p < W*H; p++) {
    const seen = visible(p), m = theirs[p], n = ours[p]
    if (seen) { both += m & n; either += m | n }
    // Shared ink dark, theirs alone red, ours alone blue.
    difference.data.set(!seen ? [225,225,225,255] : m && n ? [40,44,48,255] : m ? [226,60,50,255] : n ? [40,110,230,255] : [255,255,255,255],p*4)
  }

  // Letters: pieces of ink that do not reach the edge zone, paired by order along each row.
  const letters = data => {
    const { seen, list } = regions(Uint8Array.from(data,(v,p) => v && visible(p) ? 1 : 0),1)
    return { seen, list: list.filter(r => r.size > W*H/9000 && r.right-r.left < W*.5) }
  }
  const A = letters(theirs), B = letters(ours), scores = []
  let alone = 0
  const middle = r => [(r.left+r.right)/2,(r.top+r.bottom)/2]
  const free = new Set(B.list)
  for (const one of A.list) {
    let best = 0, pick
    for (const two of free) {
      const [ax,ay] = middle(one), [bx,by] = middle(two)
      if (Math.abs(ay-by) > H*.12 || Math.abs(ax-bx) > W*.12) continue
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const mx = Math.round(ax-bx)+dx, my = Math.round(ay-by)+dy
        let shared = 0
        for (let y = one.top; y <= one.bottom; y++) for (let x = one.left; x <= one.right; x++) {
          const X = x-mx, Y = y-my
          if (A.seen[y*W+x] === one.id && X >= 0 && X < W && Y >= 0 && Y < H && B.seen[Y*W+X] === two.id) shared++
        }
        const score = shared/(one.size+two.size-shared)
        if (score > best) { best = score; pick = two }
      }
    }
    if (!pick) { alone++; continue }
    free.delete(pick)
    scores.push(best)
  }
  paint.putImageData(new ImageData(colours,W,H),0,0)
  paint.drawImage(own,0,H+10)
  paint.putImageData(difference,0,H*2+20)
  const round = v => +v.toFixed(3)
  const place = (set, shift) => set.list.sort((a,b) => a.left-b.left).map(r => [(r.left-shift)/H,(r.right+1-shift)/H,r.top/H,(r.bottom+1)/H])
  return { overlap: round(both/either), letters: round(scores.reduce((s,v) => s+v,0)/scores.length), worst: round(Math.min(...scores)),
    'no counterpart': `${alone}/${free.size}`, pieces: `${A.list.length}/${B.list.length}`, 'length ÷ height': `${refRatio.toFixed(2)} / ${ratio.toFixed(2)}`, image: result.toDataURL(),
    theirs: place(A,0), ours: place(B,(W-width)/2) }
}

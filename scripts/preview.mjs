import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { britishColumbia, sectionsFor } from '../dist/index.js'
import { findRoadSign, roadSections } from '../dist/roads.js'
import { examples } from '../demo/all.js'

const count = examples.reduce((total,[,,signs]) => total+signs.length,0)
const browser = await chromium.launch({executablePath: process.env.CHROMIUM || chromium.executablePath()})
try {
  const page = await browser.newPage({viewport:{width:1380,height:950}})
  const errors = []
  page.on('pageerror', error => errors.push(error))
  // Serve the built files to this browser only. No listening socket or dev transforms.
  await page.context().route('http://localhost/**', route => {
    const file = new URL(route.request().url()).pathname
    if (/^\/signs\/((assets|fonts)\/)?[\w.-]+$/.test(file)) {
      return route.fulfill({path:file.replace('/signs/', 'maker/dist/')})
    }
    return /^\/(demo|dist|fonts)\/[\w.-]+$/.test(file)
      ? route.fulfill({path:'.'+file}) : route.abort()
  })
  await page.goto('http://localhost/demo/index.html')
  await page.waitForSelector('main[aria-busy=false]')
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(async () => {
    const { loadTransitFonts } = await import('/dist/index.js')
    for (const [system,text] of [['tube','Bank'],['mtr','中環'],['skyline','ʻAiea Hālawa'],['metro','Opéra']]) {
      const { family,weight,fonts } = await loadTransitFonts(system,text,{base:'/fonts/'})
      const loaded = await document.fonts.load(`${weight} 36px ${family}`,text)
      if (!fonts.length || !loaded.length) throw Error(`Missing transit font: ${system}`)
    }
  })
  assert.equal(await page.locator('.plate > svg').count(),count)
  await page.screenshot({path:'.pictures/demo.png',fullPage:true})
  await page.getByText('Canvas',{exact:true}).click()
  assert.equal(await page.locator('.plate > canvas').count(),count)
  await page.screenshot({path:'.pictures/canvas.png',fullPage:true})
  await page.setViewportSize({width:380,height:800})
  assert.equal(await page.evaluate(() => document.body.scrollWidth),380)
  assert.deepEqual(errors,[])

  const painted = await page.evaluate(() => new Promise((resolve,reject) => {
    const source = `
      import { draw, loadFonts, measure } from 'http://localhost/dist/index.js'
      import { examples } from 'http://localhost/demo/all.js'
      const canvas = new OffscreenCanvas(720,360)
      const ctx = canvas.getContext('2d')
      let count = 0
      for (const [id,,signs] of examples) for (const sign of signs) {
        await loadFonts(id,sign,{base:'http://localhost/fonts/'})
        ctx.clearRect(0,0,720,360)
        draw(ctx,id,sign,canvas)
        // The centre of the full drawing may fall between two separate blades.
        const { width, height, plate } = measure(id,sign)
        const y = 180 + (plate.y + plate.height/2 - height/2)*Math.min(720/width,360/height)
        if (!ctx.getImageData(360,y,1,1).data[3]) throw Error('Empty '+id)
        count++
      }
      postMessage(count)
    `
    const url = URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
    const worker = new Worker(url,{type:'module'})
    worker.onmessage = event => resolve(event.data)
    worker.onerror = event => reject(Error(event.message))
  }))
  assert.equal(painted,count)
  await page.goto('http://localhost/signs/index.html')
  const card = id => page.locator(`#styles label:has(input[value="${id}"])`)
  const cards = examples.length
  await page.waitForFunction(n => document.querySelectorAll('#styles span > svg').length === n,cards)
  assert.match(await card('tokyo').textContent(), /永代通り.*Eitai-dori/)
  assert.match(await card('waikiki').textContent(), /ʻŌHUA/)
  await card('los-angeles-chinatown').click()
  assert.equal(await page.inputValue('#detail'),'大學街')
  assert.equal(await page.inputValue('#third'),'300 W')
  await page.waitForSelector('#save:enabled')
  assert.equal(await page.getAttribute('canvas','aria-label'),'College Street, 大學街, 300 W')
  await card('tokyo').click()
  assert.equal(await page.getAttribute('#street','placeholder'),'永代通り')
  assert.equal(await page.inputValue('#detail'),'Eitai-dori Ave.')
  await page.fill('#street','Sunset Avenue')
  assert.equal(await page.inputValue('#detail'),'')
  await page.waitForFunction(() => document.querySelector('#styles').textContent.includes('Sunset Avenue'))
  assert.equal(await page.locator('#styles span > svg').count(),cards)
  await page.fill('#search','zurich')
  assert.equal(await page.locator('#styles label:visible').count(),1)
  await page.locator('#styles label:visible').click()
  assert.equal(await page.locator('#styles input:checked').inputValue(),'zurich')
  await page.waitForSelector('#save:enabled')
  assert.equal(await page.inputValue('#street'),'Sunset Avenue')
  await page.fill('#street','')
  assert(await page.isChecked('#samples'))
  await page.fill('#search','Jerusalem')
  await page.locator('#styles label:visible').click()
  await page.waitForSelector('#save:enabled')
  assert.equal(await page.inputValue('#third'),'Jaffa Street')
  await page.goto('http://localhost/signs/index.html#mumbai')
  await page.waitForSelector('canvas[aria-label*="Bandra"]')
  assert.match(await page.textContent('#reference'), /Transport Medium/)
  await page.getByLabel('English district').fill('Bandra West')
  await page.waitForSelector('canvas[aria-label*="Bandra West"]')
  await page.reload()
  await page.waitForSelector('#save:enabled')
  assert.equal(await page.locator('#styles input:checked').inputValue(),'mumbai')
  assert.equal(await page.getByLabel('English district').inputValue(),'Bandra (W)')
  await page.fill('#search','Москва')
  assert.equal(await page.locator('#styles label:visible input').inputValue(),'moscow')
  await page.locator('#styles label:visible').click()
  await page.waitForSelector('#save:enabled')
  assert.match(page.url(),/#moscow$/)
  await page.fill('#search','São Paulo')
  assert.equal(await page.locator('#styles label:visible input').inputValue(),'sao-paulo')
  await page.goto('http://localhost/signs/index.html#busan')
  await page.waitForSelector('canvas[aria-label*="Jungang-daero"]')
  assert(await card('korea').locator('input').isChecked())
  await page.fill('#street','Custom Road')
  await page.fill('#street','')
  assert.equal(await page.inputValue('#detail'),'Jungang-daero')
  for (const [id,,choices] of examples.filter(([id]) => ['japan','korea'].includes(id))) {
    for (const sample of choices) {
      await page.goto(`http://localhost/signs/index.html#${sample.slug}`)
      await page.waitForSelector(`canvas[aria-label*="${sample.name2}"]`)
      assert(await card(id).locator('input').isChecked())
      assert.equal(await page.locator('#local option:checked').textContent(),`${sample.city} — ${sample.name}`)
    }
  }
  for (const [query,id,slug] of [['대전','korea','daejeon'],['Osak','japan','osaka'],['横浜市','japan','yokohama']]) {
    await page.fill('#search',query)
    assert.equal(await page.locator('#styles label:visible input').inputValue(),id)
    await card(id).click()
    assert.equal(new URL(page.url()).hash,`#${slug}`)
  }
  await page.click('#sample')
  assert.equal(await page.inputValue('#detail'),'Bashamichi')
  await page.locator('#local select').selectOption({index:2})
  assert.equal(await page.inputValue('#detail'),'Midōsuji')
  assert.equal(await page.evaluate(() => document.body.scrollWidth),380)
  await page.goto('http://localhost/signs/index.html?region=british-columbia')
  await page.waitForSelector('#save:enabled')
  const designs = sectionsFor(britishColumbia).flatMap(s => s.formats)
  assert.equal(await page.locator('#styles label:visible').count(),designs.length)
  assert.equal(await page.locator('#styles h2:visible').count(),britishColumbia.families.length)
  await page.waitForFunction(n => document.querySelectorAll('#styles span > svg').length === n,designs.length)
  await page.screenshot({path:'.pictures/british-columbia.png',fullPage:true})
  await card('ubc-vancouver').click()
  await page.waitForSelector('canvas[aria-label*="šxʷyəθəstəm"]')
  assert.equal(await page.inputValue('#third'),'place for traditional instruction')
  assert.equal(await page.getByLabel('Block',{exact:true}).inputValue(),'6200')
  assert.match(await page.textContent('#reference'),/Photograph.*Noto Sans here/s)
  await page.fill('#search','musqueamview')
  assert.equal(await page.locator('#styles label:visible input').inputValue(),'vancouver-pair')
  await page.fill('#search','')
  await page.selectOption('#region','')
  assert.equal(await page.locator('#styles label:visible').count(),cards)
  assert.equal(await page.evaluate(() => document.body.scrollWidth),380)
  await page.goto('http://localhost/signs/index.html#new-delhi')
  await page.waitForSelector('canvas[aria-label*="Akbar Road"]')
  const delhi = examples.find(([id]) => id === 'new-delhi')[2][0]
  for (const line of [delhi.name,delhi.name2,delhi.name3,delhi.name4]) {
    assert((await page.getAttribute('canvas','aria-label')).includes(line))
  }
  const download = page.waitForEvent('download')
  await page.click('#save')
  assert.equal((await download).suggestedFilename(),'new-delhi-sign.png')
  assert.equal(await page.evaluate(() => document.body.scrollWidth),380)
  await page.goto('http://localhost/signs/roads.html#R-001-u')
  await page.waitForSelector('#preview svg')
  const roads = roadSections.flatMap(s => s.signs)
  assert.equal(await page.locator('#signs button:visible').count(),roads.length)
  assert.match(await page.textContent('#title'),/^R-001-u/)
  assert.equal(await page.evaluate(() => document.body.scrollWidth),380)
  await page.fill('#search','kamloops')
  await page.locator('#signs button:visible').first().click()
  const before = await page.innerHTML('#preview')
  await page.locator('.fields input').first().fill('MERRITT')
  assert.notEqual(await page.innerHTML('#preview'),before)
  await page.locator('.fields input').first().fill('漢')
  assert.match(await page.textContent('[role=alert]'),/no letters/)
  assert(await page.isDisabled('#png'))
  await page.locator('.fields input').first().fill('MERRITT')
  for (const type of ['svg','png']) {
    const saved = page.waitForEvent('download')
    await page.click(`#${type}`)
    assert.match((await saved).suggestedFilename(),new RegExp(`^[\\w-]+\\.${type}$`))
  }
  await page.fill('#search','')
  await page.selectOption('#section','wine')
  assert.equal(await page.locator('#signs button:visible').count(),roadSections.find(s => s.id === 'wine').signs.length)
  await page.setViewportSize({width:1380,height:950})
  const speed = roads.find(s => s.id !== 'R-001-u' && s.items.some(i => i.v === 'number'))
  await page.goto(`http://localhost/signs/roads.html?section=regulatory#${encodeURIComponent(speed.id)}`)
  await page.waitForFunction(() => document.querySelectorAll('#signs svg').length > 12)
  assert.equal(findRoadSign(speed.id),speed)
  await page.screenshot({path:'.pictures/roads.png'})
  assert.deepEqual(errors,[])
  console.log(`${roads.length} road signs, and ${count} signs in SVG, Canvas and OffscreenCanvas. See .pictures/`)
} finally {
  await browser.close()
}

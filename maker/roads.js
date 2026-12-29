import { findRoadSign, gapReasons, measureRoadSign, roadFields, roadSections, roadSignSVG, roadSymbols } from '../dist/roads.js'

const $ = selector => document.querySelector(selector)
const preview = $('#preview'), message = $('[role=alert]'), fields = $('.fields'), search = $('#search'), section = $('#section'), signs = $('#signs')
const normalize = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const said = sign => sign.items.flatMap(i => 'f' in i ? [i.t] : []).join(' ')

const cards = new Map()
// Pictures are drawn when their card comes near the window.
const seen = new IntersectionObserver(entries => {
  for (const { isIntersecting, target } of entries) if (isIntersecting) {
    target.firstChild.innerHTML = roadSignSVG(cards.get(target).sign)
    seen.unobserve(target)
  }
},{ rootMargin: '400px' })

for (const { id, label, signs: list } of roadSections) {
  section.add(new Option(`${label} (${list.length})`,id))
  for (const sign of list) {
    const button = document.createElement('button')
    const picture = document.createElement('span'), number = document.createElement('b'), title = document.createElement('span')
    picture.ariaHidden = 'true'
    number.textContent = sign.id
    title.textContent = sign.title
    button.append(picture,number,title)
    button.onclick = () => {
      show(sign)
      if ($('.sky').getBoundingClientRect().top < 0) scrollTo(0,0)
    }
    cards.set(button,{ sign, section: id, text: normalize([sign.id,sign.title,said(sign),...sign.sizes.map(s => s[0])].join(' ')) })
    signs.append(button)
    seen.observe(button)
  }
}

let current
const inputs = new Map(), names = { number: 'Number', distance: 'Distance', time: 'Time', text: 'Wording' }
const values = () => Object.fromEntries([...inputs].map(([key, input]) => [key,input.value]))
function draw() {
  try {
    preview.innerHTML = roadSignSVG(current,values())
    message.textContent = ''
  } catch {
    message.textContent = 'This sign has no letters for that. Try plain letters and figures.'
  }
  $('#svg').disabled = $('#png').disabled = !!message.textContent
}
function show(sign, write = true) {
  current = sign
  for (const input of inputs.values()) input.parentElement.remove()
  inputs.clear()
  for (const { key, example } of roadFields(sign)) {
    const label = document.createElement('label'), input = document.createElement('input')
    input.placeholder = example
    input.maxLength = 40
    input.oninput = draw
    label.append(names[key.replace(/\d+$/,'')]+key.replace(/^\D+/,' ').trimEnd(),input)
    $('#svg').before(label)
    inputs.set(key,input)
  }
  const home = roadSections.find(s => s.signs.includes(sign)), about = $('#about'), link = document.createElement('a')
  link.href = `${home.url}#page=${sign.page}`
  link.textContent = `Ministry catalogue, ${home.label}, PDF page ${sign.page}`
  $('#title').textContent = `${sign.id} · ${sign.title}`
  const sizes = sign.sizes.map(([code,w,h]) => `${code} ${w} × ${h} mm`).join(', ')
  const own = roadSymbols(sign).map(s => `${s.name.replaceAll('-',' ')} (${s.from})`).join('; ')
  about.replaceChildren(sizes && `Sizes: ${sizes}. `,own && `Pictograms that stand in for the ministry’s: ${own}. `,
    `Overlap with the catalogue picture: ${Math.round(sign.overlap*100)} %. `,link)
  preview.ariaLabel = `${sign.id}, ${sign.title}`
  for (const [button, card] of cards) button.ariaPressed = card.sign === sign
  if (write) history.replaceState(null,'',`#${encodeURIComponent(sign.id)}`)
  draw()
}

function filter() {
  const query = normalize(search.value.trim()), words = query.split(/\s+/)
  let count = 0
  for (const [button, card] of cards) {
    const match = (!section.value || card.section === section.value) && words.every(w => card.text.includes(w))
    button.hidden = !match
    if (match) count++
  }
  $('#count').textContent = count ? `${count} signs` : 'No signs match. Try another number or word.'
  const chosen = roadSections.filter(s => !section.value || s.id === section.value), missing = $('#gaps'), lists = missing.querySelector('div')
  lists.replaceChildren()
  let total = 0
  for (const { label, gaps } of chosen) for (const { reason, signs: list } of gaps) {
    const line = document.createElement('p'), bold = document.createElement('b')
    bold.textContent = `${label}. ${gapReasons[reason]}: `
    line.append(bold,list.map(([number, title]) => title ? `${number} ${title}` : number).join(' · '))
    lists.append(line)
    total += list.length
  }
  missing.firstElementChild.textContent = `${total} more in the catalogue are not drawn`
  missing.hidden = !!query || !total
}
search.oninput = filter
section.onchange = () => {
  const url = new URL(location)
  if (section.value) url.searchParams.set('section',section.value)
  else url.searchParams.delete('section')
  history.replaceState(null,'',url)
  filter()
}

function download(blob, type) {
  const link = document.createElement('a')
  link.download = `${current.id.replace(/[^\w-]+/g,'-').replace(/-$/,'')}.${type}`
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href),1000)
}
const file = () => new Blob([roadSignSVG(current,values())],{ type: 'image/svg+xml' })
$('#svg').onclick = () => download(file(),'svg')
$('#png').onclick = async () => {
  const { width, height } = measureRoadSign(current,values()), scale = 2400/Math.max(width,height)
  const image = new Image(), url = URL.createObjectURL(file()), canvas = document.createElement('canvas')
  image.src = url
  await image.decode()
  canvas.width = Math.round(width*scale)
  canvas.height = Math.round(height*scale)
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  URL.revokeObjectURL(url)
  canvas.toBlob(blob => download(blob,'png'))
}

const linked = () => findRoadSign(decodeURIComponent(location.hash.slice(1)))
onhashchange = () => { const sign = linked(); if (sign) show(sign) }
section.value = new URLSearchParams(location.search).get('section') ?? ''
if (section.selectedIndex < 0) section.value = ''
filter()
show(linked() ?? roadSections.find(s => s.id === section.value)?.signs[0] ?? findRoadSign('R-001-u'),false)

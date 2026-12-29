import { draw, formatPeriod, letteringFor, loadFonts, measure, sectionsFor, styleFor, toSVG } from '../dist/index.js'
import { typefaces } from './typefaces.js'
import { examples, regions } from '../demo/all.js'

const street = document.querySelector('#street')
const detail = document.querySelector('#detail')
const third = document.querySelector('#third')
const samples = document.querySelector('#samples')
const local = document.querySelector('#local select')
const search = document.querySelector('#search')
const region = document.querySelector('#region')
const styles = document.querySelector('#styles')
const canvas = document.querySelector('canvas')
const message = document.querySelector('[role=alert]')
const save = document.querySelector('#save')
const fonts = { base: './fonts/' }
const fields = {
  ...Object.fromEntries(examples.filter(([id]) => id.endsWith('-chinatown'))
    .map(([id]) => [id, ['name2', 'Chinese name']])),
  'london-banglatown': ['name2', 'Bengali name'],
  'toronto-koreatown': ['name2', 'Korean inscription'],
  'san-francisco': ['block', 'Block'],
  'los-angeles': ['block', 'Block'],
  'los-angeles-historic': ['block', 'Block'],
  honolulu: ['block', 'Block'],
  'beverly-hills': ['block', 'Block'],
  waikiki: ['block', 'Block'],
  london: ['district', 'Postcode district'],
  birmingham: ['district', 'Postal district'],
  glasgow: ['district', 'Neighbourhood'],
  paris: ['district', 'Arrondissement'],
  'new-orleans': ['name2', 'French name'],
  korea: ['name2', 'Romanization'],
  japan: ['name2', 'Romanization'],
  'fukuoka-tenjin': ['name2', 'Romanization'],
  generic: ['name2', 'Second line'],
  warsaw: ['district', 'District'],
  szczecin: ['district', 'District'],
  toronto: ['district', 'Neighbourhood'],
  ...Object.fromEntries(['dhaka', 'new-delhi', 'kolkata', 'karachi', 'lahore', 'cairo',
    'bengaluru', 'hyderabad', 'chennai', 'ahmedabad'].map(id => [id, ['name2', 'English name']])),
  perth: ['block', 'Number'],
  adelaide: ['name2', 'Second name'],
  guangzhou: ['name2', 'Romanization'],
  moscow: ['name2', 'Transliteration'],
  'sao-paulo': ['name2', 'Short name'],
  brasilia: ['name2', 'Second block'],
  fortaleza: ['district', 'Neighbourhood'],
  'dubai-zaabeel': ['name2', 'Arabic name'],
  'rio-corner': ['name2', 'Biography'],
  tokyo: ['name2', 'Second line'],
  houston: ['block', 'Block'],
  phoenix: ['block', 'Block'],
  calgary: ['district', 'Direction'],
  edmonton: ['district', 'Direction'],
  'hong-kong': ['name2', 'Second line'],
  macau: ['name2', 'Chinese name'],
  dubai: ['name2', 'Arabic name'],
  ...Object.fromEntries(['helsinki', 'brussels', 'dublin', 'athens', 'bangkok', 'taipei',
    'shanghai', 'beijing', 'mumbai', 'jerusalem', 'wellington']
    .map(id => [id, ['name2', 'Second line']])),
  'rio-de-janeiro': ['name2', 'Biography'],
  vienna: ['district', 'District'],
  prague: ['district', 'District'],
  budapest: ['district', 'District'],
  liverpool: ['district', 'Postcode'],
  istanbul: ['district', 'District'],
  montreal: ['district', 'Borough'],
  'vancouver-blue': ['district', 'Neighbourhood'],
  'washington-dc': ['district', 'Quadrant'],
  seattle: ['district', 'Direction'],
  portland: ['district', 'Direction'],
  philadelphia: ['block', 'Block'],
  stockholm: ['block', 'Block range'],
  sydney: ['block', 'Address range'],
  'buenos-aires': ['block', 'Block range'],
}

const extraFields = {
  'fukuoka-tenjin': ['block', 'Marker'],
  hyderabad: ['name3', 'Urdu name'],
  chennai: ['district', 'Zone'],
  'new-delhi': ['name3', 'Punjabi name'],
  'sao-paulo': ['block', 'Postal code'],
  fortaleza: ['block', 'Postal code'],
  moscow: ['block', 'House number'],
  guangzhou: ['name3', 'Left cross street'],
  toronto: ['block', 'Address'],
  mumbai: ['name3', 'Marathi district'],
  'rio-de-janeiro': ['district', 'District'],
  jerusalem: ['name3', 'Third line'],
  'san-francisco-chinatown': ['block', 'Block'],
  'los-angeles-chinatown': ['block', 'Block'],
  'honolulu-chinatown': ['block', 'Block'],
  'vancouver-chinatown': ['block', 'Block'],
  'london-chinatown': ['district', 'Postcode district'],
  'london-banglatown': ['district', 'Postcode district'],
}

// Catalogued designs name their own fields: the first two have places, the rest follow.
const formats = new Map(regions.flatMap(r => r.formats.map(f => [f.id, f])))
for (const [id, format] of formats) {
  const [first, next] = format.fields.map(f => [f.key, f.label])
  if (first) fields[id] = first
  if (next) extraFields[id] = next
}

let style
const additional = new Map()
let localExample
let revision = 0
async function render() {
  const current = ++revision
  const sign = { name: street.value.trim() || street.placeholder }
  if (localExample) {
    const { arrow, outer, green } = localExample
    Object.assign(sign, { arrow, outer, green })
    if (style === 'guangzhou') sign.suffixDirection = localExample.suffixDirection
  }
  save.disabled = true
  message.textContent = ''
  if (fields[style] && detail.value.trim()) sign[fields[style][0]] = detail.value.trim()
  if (extraFields[style] && third.value.trim()) sign[extraFields[style][0]] = third.value.trim()
  for (const [key, input] of additional) {
    if (key === 'from' || key === 'to') continue
    if (input.value.trim()) sign[key] = input.value.trim()
  }
  const from = additional.get('from')?.value.trim(), to = additional.get('to')?.value.trim()
  if (from && to) sign.range = { from, to }
  try {
    await loadFonts(style, sign, fonts)
    if (current !== revision) return
    const { width, height } = measure(style, sign)
    canvas.width = 2400
    canvas.height = Math.round(canvas.width * height / width)
    draw(canvas.getContext('2d'), style, sign, canvas)
    const lettering = new Set()
    for (const stack of letteringFor(style, sign)) {
      for (const face of stack.replaceAll('"', '').split(', ')) {
        if (face === 'system-ui') {
          lettering.add('Device fonts')
          break
        }
        if (face === 'sans-serif') continue
        lettering.add(face.replace(/^SMS /, '').replace(/ (Ext|Cyrillic)$/, ''))
        if (face.startsWith('SMS ')) break
      }
    }
    document.querySelector('#lettering').textContent = `Preview font choices: ${[...lettering].join(' · ') || 'Drawn lettering'}`
    describe(formats.get(style))
    canvas.setAttribute('aria-label', [sign.name, sign.name2, sign.name3, sign.name4, sign.block, sign.district].filter(Boolean).join(', '))
    canvas.hidden = false
    save.disabled = false
  } catch (error) {
    if (current !== revision) return
    console.error(error)
    canvas.hidden = true
    message.textContent = 'Could not draw this sign. Edit the name or try again.'
  }
}

const kinds = { drawing: 'Official drawing', photograph: 'Photograph', text: 'Written description only' }
function describe(format) {
  const reference = document.querySelector('#reference')
  if (!format) {
    reference.textContent = typefaces[style] ? `On the street: ${typefaces[style]}` : ''
    return
  }
  const { evidence, period, observed, limitations, references } = format
  const dates = period ? `, in use ${formatPeriod(period)}` : observed ? `, seen ${observed.join(' and ')}` : ''
  reference.textContent = `Drawn from: ${kinds[evidence]}${dates}. ${limitations} Sources: `
  references.forEach(({ title, url }, i) => {
    const link = document.createElement('a')
    link.href = url
    link.textContent = title
    reference.append(i ? ' · ' : '', link)
  })
}

function select(id, sample) {
  style = id
  localExample = sample
  const example = sample ?? examples.find(([key]) => key === id)[2][0]
  street.placeholder = example.name
  if (sample) street.value = ''
  const [key, title] = fields[id] ?? []
  detail.parentElement.hidden = !key
  detail.previousElementSibling.textContent = title ?? ''
  detail.maxLength = key === 'name2' ? 60 : 24
  detail.placeholder = sample?.[key] ?? ''
  detail.value = sample ? [sample[key], key === 'block' ? sample.suffixDirection : null].filter(v => v != null).join(' ') : ''
  const [extra, caption] = extraFields[id] ?? []
  third.parentElement.hidden = !extra
  third.previousElementSibling.textContent = caption ?? ''
  third.value = sample?.[extra] ?? ''
  for (const input of additional.values()) input.parentElement.remove()
  additional.clear()
  function add(key, title, value) {
    const label = document.createElement('label')
    const input = document.createElement('input')
    input.maxLength = key === 'name4' ? 60 : 32
    input.value = value ?? ''
    input.oninput = render
    label.append(title, input)
    save.before(label)
    additional.set(key, input)
  }
  for (const { key, label } of formats.get(id)?.fields.slice(2) ?? []) add(key, label, sample?.[key])
  if (id === 'mumbai') add('district', 'English district', sample?.district)
  if (id === 'new-delhi') {
    add('name4', 'Urdu name', sample?.name4)
    add('block', 'PIN code', sample?.block)
  }
  if (id === 'guangzhou') add('name4', 'Right cross street', sample?.name4)
  if (id === 'chennai') add('block', 'Ward', sample?.block)
  if (id === 'rio-de-janeiro') add('block', 'Postal code', sample?.block)
  if (['warsaw', 'szczecin', 'shanghai', 'rio-de-janeiro', 'sao-paulo', 'belo-horizonte',
    'brisbane', 'korea'].includes(id)) {
    add('from', 'From', sample?.range?.from)
    add('to', 'To', sample?.range?.to)
  }
  render()
}

const cards = examples.map(([id, city, choices]) => {
  const label = document.createElement('label')
  label.innerHTML = `<input type="radio" name="style" value="${id}">
    <span><span aria-hidden="true"></span><span>${city}</span></span>`
  const radio = label.querySelector('input')
  const card = { id, city, choices, label, radio, preview: label.querySelector('span span') }
  radio.onclick = () => {
    choose(card, card.match ?? choices[0], samples.checked || !street.value.trim())
    if (document.querySelector('.sky').getBoundingClientRect().top < 0) window.scrollTo(0, 0)
  }
  styles.append(label)
  return card
})

let active, selected
function choose(card, sample, showSample, writeHash = true) {
  const changed = active !== card
  active = card
  selected = sample
  if (writeHash) history.replaceState(null, '', `#${sample.slug ?? card.id}`)
  card.radio.checked = true
  local.parentElement.hidden = !sample.city
  if (sample.city) {
    local.replaceChildren(...card.choices.map(sign => new Option(`${sign.city} — ${sign.name}`)))
    local.selectedIndex = card.choices.indexOf(sample)
  }
  if (showSample) select(card.id, sample)
  else if (changed) select(card.id)
  updateGrid()
}

let gridRevision = 0
async function updateGrid() {
  const current = ++gridRevision
  const name = street.value.trim() || street.placeholder
  const warning = document.querySelector('#warning')
  warning.textContent = ''
  await Promise.all(cards.map(async card => {
    const { id, preview } = card
    const sample = card.match ?? (card === active && selected.city ? selected : card.choices[0])
    const key = samples.checked ? sample : name
    if (card.rendered === key) return
    const sign = samples.checked ? sample : { name }
    try {
      await loadFonts(id, sign, fonts)
      if (current === gridRevision) {
        preview.innerHTML = toSVG(id, sign)
        card.rendered = key
      }
    } catch (error) {
      if (current !== gridRevision) return
      console.error(error)
      card.rendered = undefined
      preview.replaceChildren()
      warning.textContent = 'Some previews could not load. Edit the street name to retry.'
    }
  }))
}

// A region shows its own designs by family, then what is documented but not drawn yet.
const listed = regions.map(r => {
  const parts = sectionsFor(r).map(({ label, summary, formats, gaps }) => {
    const title = document.createElement('h2'), note = document.createElement('p'), missing = document.createElement('p')
    title.textContent = label
    note.textContent = summary ?? ''
    missing.textContent = gaps.length ? `Not drawn yet: ${gaps.map(g => `${g.label}. ${g.note}`).join(' ')}` : ''
    return { nodes: [title, note, ...formats.map(f => cards.find(c => c.id === f.id).label), missing], title, texts: [note, missing] }
  })
  return { ...r, parts }
})
for (const { id, name } of regions) region.add(new Option(name, id))
region.onchange = () => {
  const chosen = listed.find(r => r.id === region.value)
  styles.replaceChildren(...chosen ? chosen.parts.flatMap(p => p.nodes) : cards.map(c => c.label))
  const url = new URL(location)
  if (chosen) url.searchParams.set('region', chosen.id)
  else url.searchParams.delete('region')
  history.replaceState(null, '', url)
  search.oninput()
}

const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const told = (id, query) => {
  const format = formats.get(id)
  return format && normalize([format.place, ...format.examples.flatMap(s => [s.name, s.name2 ?? ''])].join(' ')).includes(query)
}
search.oninput = () => {
  const query = normalize(search.value.trim())
  const match = styleFor({ city: search.value })
  let refresh = false
  for (const card of cards) {
    const { label, city, id, choices } = card
    const sample = query && !normalize(city).includes(query) ? choices.find(sign => sign.city &&
      (normalize(sign.city).includes(query) || sign.slug === match)) : undefined
    if (card.match !== sample) {
      card.match = sample
      card.preview.nextElementSibling.textContent = sample ? `${sample.city} (${city.split(' · ')[0]})` : city
      refresh = true
    }
    label.hidden = !sample && id !== match && !normalize(city).includes(query) && !id.includes(query) && !told(id, query)
  }
  if (refresh) updateGrid()
  for (const { nodes, title, texts } of listed.find(r => r.id === region.value)?.parts ?? []) {
    title.hidden = !nodes.some(n => n.localName === 'label' && !n.hidden)
    for (const text of texts) text.hidden = title.hidden || !!query || !text.textContent
  }
  document.querySelector('#empty').hidden = cards.some(({ label }) => label.isConnected && !label.hidden)
}
samples.onchange = () => {
  if (!samples.checked && !street.value.trim()) street.value = street.placeholder
  updateGrid()
}
let timer
street.oninput = () => {
  samples.checked = !street.value.trim()
  if (samples.checked) select(style, selected)
  else if (localExample) select(style)
  else render()
  clearTimeout(timer)
  timer = setTimeout(updateGrid, 120)
}
detail.oninput = third.oninput = render
function tryExample(sample) {
  samples.checked = true
  choose(active, sample, true)
}
local.onchange = () => tryExample(active.choices[local.selectedIndex])
document.querySelector('#sample').onclick = () => {
  const { choices } = active
  tryExample(localExample ? choices[(choices.indexOf(selected) + 1) % choices.length] : selected)
}
save.onclick = () => {
  const link = document.createElement('a')
  link.download = `${selected.slug ?? style}-sign.png`
  link.href = canvas.toDataURL()
  link.click()
}
function showSelection() {
  const slug = location.hash.slice(1)
  const start = listed.find(r => r.id === region.value)?.formats[0].id
  const card = cards.find(card => card.id === slug || card.choices.some(sign => sign.slug === slug)) ??
    cards.find(card => card.id === start) ?? cards[0]
  samples.checked = true
  choose(card, card.choices.find(sign => sign.slug === slug) ?? card.choices[0], true, false)
}
window.onhashchange = showSelection
region.value = new URLSearchParams(location.search).get('region') ?? ''
if (region.selectedIndex > 0) region.onchange()
else region.value = ''
showSelection()

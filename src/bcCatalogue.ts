import type { Field, SignFormat, SignRegion, Source } from './catalogue.js'

const standards = 'https://www2.gov.bc.ca/assets/gov/driving-and-transportation/transportation-infrastructure/engineering-standards-and-guidelines/traffic-engineering-and-safety/traffic-engineering/traffic-signs-and-pavement-markings/standard-traffic-signs/standard-traffic-signs/'
const source = (title: string, url: string): Source => ({ title, url })
const guide = source('Catalogue of Standard Traffic Signs, Section 7 Guide Signs',`${standards}guide_signs.pdf`)
const information = source('Catalogue of Standard Traffic Signs, Section 6 Information Signs',`${standards}information_signs.pdf`)
const manual1955 = source('1955 British Columbia Manual on Standard Traffic Control Devices (superseded)','https://www2.gov.bc.ca/assets/gov/driving-and-transportation/reports-and-reference/reports-and-studies/external-links-for-tranbc-historical-references/1955-bc-manual-standard-traffic-control-devices-superceded.pdf')
const kelowna = source('Kelowna Schedule 5 Standard Details, SS-R62, public-engagement draft, 11 July 2022','https://hdp-ca-prod-app-kelowna-involved-files.s3.ca-central-1.amazonaws.com/7116/8310/2842/0017714dec1855bde5cfad79c8c4c9f6_Schedule_5_Standard_Details.pdf')
const nanaimo = source('Nanaimo Engineering Standards, section 8, Edition 15, June 2026','https://www.nanaimo.ca/docs/doing-business/engineering-standards/section-8.pdf')
const nanaimo2019 = source('Nanaimo MoESS Edition 12, November 2019, drawing E-15.1','https://maps.nanaimo.ca/docs/default-document-library/moess-edition-12-november-2019-complete-binder.pdf')
const viewRoyal = source('View Royal Bylaw 985, drawing VRSD-R6','https://www.viewroyal.ca/assets/Town~Hall/Bylaws/985%20-%20Subdivision%20and%20Servicing%20Bylaw.pdf')
const surrey = source('Surrey Corporate Report 2026-R099, policy figures 1 to 5','https://www.surrey.ca/sites/default/files/corporate-reports/CR_2026-R099.pdf')
const auction = source('BC Association auction of District of North Vancouver signs, January 2021','https://www.32auctions.com/bcastreetsigns')
const northShore = source('North Shore Daily Post, 20 February 2021','https://www.northshoredailypost.com/bid-for-these-old-dnv-street-signs')
const chek = source('CHEK News, November 2021','https://cheknews.ca/downtown-victoria-street-signs-with-bastion-icon-being-replaced-over-time-for-legibility-913955/')
const commons = (title: string, file: string) => source(`Wikimedia Commons: ${title}`,`https://commons.wikimedia.org/wiki/File:${file}`)

const block: Field = { key: 'block', label: 'Block', maxLength: 8 }
const second = (label: string): Field => ({ key: 'name2', label, maxLength: 60 })
const gloss: Field = { key: 'name3', label: 'Meaning', maxLength: 60 }
const panel: Field = { key: 'district', label: 'End panel', maxLength: 16 }

const redrawn = 'Letters are our own drawing of the guide-sign alphabet; those absent from the artwork are extrapolated.'
const estimated = 'Proportions, colour and letter spacing are read from a photograph. The height is assumed.'

type Shared = 'family' | 'place' | 'evidence' | 'references'
const group = (shared: Pick<SignFormat, Shared>, formats: Omit<SignFormat, Shared>[]): SignFormat[] => formats.map(f => ({ ...shared, ...f }))

const provincial = { family: 'provincial', place: 'British Columbia', evidence: 'drawing', references: [guide] } as const
const formats: SignFormat[] = [
  ...group(provincial,[
    { id: 'bc-ministry', label: 'Highway side road (G-007-1)', description: 'Green post blade, 152 mm high, with a raised street type.',
      limitations: 'The published Highway Gothic lower case is about 9% wider than the cut in the ministry’s artwork.',
      fields: [], examples: [{ name: 'Chu Chua Road' }] },
    { id: 'bc-ministry-overhead', label: 'Signal arm (G-007-2)', description: 'Green sign on a traffic-signal arm, 300 mm high.',
      limitations: redrawn, fields: [], examples: [{ name: 'Coldstream Road' }] },
    { id: 'bc-ministry-directions', label: 'Signal arm, two streets (G-007-3)', description: 'The left turn above, the right turn below.',
      limitations: redrawn, fields: [second('Street to the right')], examples: [{ name: 'Pacific Way', name2: 'Beach Road' }] },
    { id: 'bc-ministry-ahead', label: 'Street ahead (G-008-1)', description: 'Warns of the next street name.',
      limitations: redrawn, fields: [], examples: [{ name: 'McBride Drive' }] },
    { id: 'bc-ministry-ahead-directions', label: 'Streets ahead (G-008-2)', description: 'Two streets with arrows over AHEAD.',
      limitations: `${redrawn} The lower arrow stands about 25 mm nearer the edge than in the artwork.`,
      fields: [second('Street to the right')], examples: [{ name: 'Pacific Way', name2: 'Beach Avenue' }] },
  ]),
  ...group({ ...provincial, references: [information] },[
    { id: 'bc-structure', label: 'Bridge name (I-003)', description: 'White on green, with 75 mm letters on two lines.',
      limitations: redrawn, fields: [], examples: [{ name: 'Alexandra Bridge' }] },
    { id: 'bc-river', label: 'River name (I-003)', description: 'Green on white, the pair to the bridge sign.',
      limitations: redrawn, fields: [], examples: [{ name: 'Bonaparte River' }] },
  ]),
  ...group({ ...provincial, references: [manual1955] },[
    { id: 'bc-creek-1955', label: 'Creek name, 1955 (G-13)', period: [1955,1955], description: 'Black on white, 24 by 8 inches, in Series D capitals.',
      limitations: 'Sizes are printed. The period is the manual’s year; the last year of use was not found.',
      fields: [], examples: [{ name: 'Stawamus River' }] },
    { id: 'bc-town-1955', label: 'Entering a town, 1955 (G-22)', period: [1955,1955], description: 'Black on white, 36 by 18 inches.',
      limitations: 'Sizes are printed; the town here is invented. The period is the manual’s year; the last year of use was not found.',
      fields: [second('Third line')], examples: [{ name: 'Sampleton', name2: 'Unincorporated' }] },
  ]),

  { id: 'vancouver', label: 'Vancouver', place: 'Vancouver', family: 'mainland', evidence: 'photograph', observed: [2022],
    description: 'Black field with a slanted pole end on a white plate, in mixed case.',
    limitations: `${estimated} The city’s manual was not reachable to confirm sizes.`,
    references: [source('Global News, August 2022','https://globalnews.ca/news/9043277/'),
      source('CTV News, August 2022','https://bc.ctvnews.ca/someone-covered-the-c-in-every-trutch-street-sign-in-vancouver-1.6015246')],
    fields: [block], examples: [{ name: 'Granville Street', block: 700 }, { name: 'Water Street', block: 300 }] },
  { id: 'vancouver-capitals', label: 'Vancouver · Capitals', place: 'Vancouver', family: 'mainland', evidence: 'photograph', observed: [2011],
    description: 'The older black blade, in condensed capitals.',
    limitations: `${estimated} One photograph; the small crest is left out.`,
    references: [commons('Robson Street sign','Robson_Street_Sign_-_West_End_-_Vancouver_BC_-_Canada.jpg')],
    fields: [block], examples: [{ name: 'Robson Street', block: 1100 }] },
  { id: 'surrey', label: 'Surrey', place: 'Surrey', family: 'mainland', evidence: 'drawing', observed: [2017,2019],
    description: 'Wide numbers on green, with a black strip for a commemorative or heritage name.',
    limitations: 'The policy figures carry no dimensions and differ from each other in green and in lettering. The height is assumed.',
    references: [surrey,commons('Cloverdale street sign','Cloverdale_Street_sign.jpg')],
    fields: [second('Commemorative or heritage name')],
    examples: [{ name: '55 Avenue', name2: 'Woodward Way' }, { name: '152 Street', name2: 'Johnston Road' }, { name: '176 Street' }] },
  { id: 'richmond-bc', label: 'Richmond', place: 'Richmond', family: 'mainland', evidence: 'photograph', observed: [2022],
    description: 'Green rounded field on a white plate, in capitals.', limitations: `${estimated} The city’s own drawing (SD_ST-NAME) was not found.`,
    references: [source('Richmond News, April 2022','https://www.richmond-news.com/local-news/steven-point-honoured-at-richmond-street-named-after-him-5316313')],
    fields: [block], examples: [{ name: 'Point Avenue', block: 3000 }] },
  { id: 'north-vancouver-district', label: 'District of North Vancouver · Former', place: 'District of North Vancouver', family: 'mainland',
    evidence: 'photograph', observed: [2021], description: 'Black capitals on a white extruded blade, replaced from the winter of 2020–21.',
    limitations: 'Blades of 24 × 6 to 42 × 8 inches were auctioned; this is an 8 inch one. Proportions are read from a photograph.', references: [auction,northShore],
    fields: [block], examples: [{ name: 'Berkley Road', block: 1800 }] },
  { id: 'west-vancouver', label: 'West Vancouver', place: 'West Vancouver', family: 'mainland', evidence: 'photograph', observed: [2012],
    description: 'Blue with a white edge, in mixed case.', limitations: `${estimated} One angled photograph, not overlaid.`,
    references: [commons('Westhill Way','Westhill_Way_-_West_Vancouver_(6978573013).jpg')],
    fields: [block], examples: [{ name: 'Westhill Drive', block: 2500 }] },
  { id: 'chilliwack', label: 'Chilliwack', place: 'Chilliwack', family: 'mainland', evidence: 'photograph', observed: [2023],
    description: 'Green capitals on a white extruded blade.', limitations: `${estimated} One angled photograph, not overlaid.`,
    references: [source('Fraser Valley Current, June 2023','https://fvcurrent.com/p/trutch-avenue-chilliwack-renaming')],
    fields: [], examples: [{ name: 'Vicars Avenue' }] },

  { id: 'victoria', label: 'Victoria', place: 'Victoria', family: 'island', evidence: 'photograph', observed: [2022],
    description: 'Blue blade, here with room for a second language.',
    limitations: `${estimated} The only photograph is of a two-language sign, so a plain one may be laid out differently.`,
    references: [source('Capital Daily, July 2022','https://capitaldaily.ca/news/victoria-officially-renames-trutch-street-to-suit-street'),
      source('City of Victoria','https://www.victoria.ca/node/987')],
    fields: [second('Second line'),block], examples: [{ name: 'Su\'it Street', name2: 'səʔít (say-EET)', block: 500 }, { name: 'Cook Street', block: 900 }] },
  { id: 'victoria-downtown', label: 'Victoria · Downtown', place: 'Victoria', family: 'island', evidence: 'photograph', period: [2021,null],
    description: 'Black blade with light capitals, replacing the signs with a bastion.', limitations: `${estimated} Angled photograph, not overlaid.`,
    references: [chek], fields: [block], examples: [{ name: 'Government Street', block: 1400 }] },
  { id: 'oak-bay', label: 'Oak Bay', place: 'Oak Bay', family: 'island', evidence: 'photograph',
    description: 'Green with a stopped street type.', limitations: `${estimated} Angled photograph of unknown date, not overlaid.`,
    references: [source('Oak Bay News, November 2026','https://oakbaynews.com/2026/11/16/oak-bay-greenlights-street-naming-renaming-policy/')],
    fields: [block], examples: [{ name: 'Wilmot Place', block: 1500 }] },
  ...group({ family: 'island', place: 'View Royal', evidence: 'drawing', references: [viewRoyal] },[
    { id: 'view-royal', label: 'View Royal', description: 'Dark blue, 6 inches high, with a yellow end panel where a street has no exit.',
      limitations: 'Helvetica Compact is specified; Arimo narrowed stands in. The drawing itself shows a substituted font. The town crest is left out.',
      fields: [panel], examples: [{ name: 'Barker Road', district: 'No Exit' }] },
    { id: 'view-royal-private', label: 'View Royal · Private road', description: 'The 9 inch blade for private roads.',
      limitations: 'Highway Gothic D stands in for the specified E(M). The drawing itself shows a substituted font. The town crest is left out.',
      fields: [panel], examples: [{ name: 'Carly Lane', district: 'No Exit' }] },
  ]),
  ...group({ family: 'island', place: 'Nanaimo', evidence: 'text', references: [nanaimo,nanaimo2019] },[
    { id: 'nanaimo', label: 'Nanaimo', description: 'White on blue, 200 mm high, in Helvetica Medium.',
      limitations: 'Written specification only: the layout, border and shade are ours. Arimo Semibold stands in for Helvetica Medium.',
      fields: [], examples: [{ name: 'Commercial Street' }] },
    { id: 'nanaimo-overhead', label: 'Nanaimo · Overhead', description: 'The 300 mm signal-arm sign, in the lengths the city stocks.',
      limitations: 'The drawing gives blanks and brackets, not lettering, which here follows the post sign.', fields: [], examples: [{ name: 'Bowen Road' }] },
  ]),

  ...group({ family: 'interior', place: 'Kelowna', evidence: 'drawing', references: [kelowna] },[
    { id: 'kelowna', label: 'Kelowna', description: 'Blue on white, 150 mm high.',
      limitations: `${redrawn} The drawing says blue without giving a shade.`, fields: [block], examples: [{ name: 'Pandosy Street', block: 2900 }] },
    { id: 'kelowna-oversize', label: 'Kelowna · Oversize', description: 'For fast or multilane roads, with an arrow.',
      limitations: `${redrawn} The drawing says blue without giving a shade.`, fields: [block], examples: [{ name: 'Gordon Drive', block: 1800 }] },
    { id: 'kelowna-advance', label: 'Kelowna · Advance', description: 'Names the next street, with its type below.',
      limitations: `${redrawn} The arrow is the ministry’s, shorter than the one drawn.`, fields: [], examples: [{ name: 'Springfield Road' }] },
    { id: 'kelowna-overhead', label: 'Kelowna · Signal arm', description: 'The 380 mm sign on signal arms.',
      limitations: `${redrawn} The drawing says blue without giving a shade.`, fields: [block], examples: [{ name: 'Bernard Avenue', block: 500 }] },
  ]),
  { id: 'kamloops', label: 'Kamloops', place: 'Kamloops', family: 'interior', evidence: 'photograph', observed: [2021,2023],
    description: 'Green extruded blade with the block number above the street type.', limitations: estimated,
    references: [commons('St. Paul Street at 3rd Avenue','St._Paul_Street_at_3rd._Avenue,_Kamloops.jpg'),
      commons('Nicola Street at 10th Avenue','Nicola_Street_at_10th_Avenue,_Kamloops.jpg')],
    fields: [block], examples: [{ name: 'St Paul Street', block: 200 }, { name: '3rd Avenue', block: 400 }] },
  { id: 'prince-george', label: 'Prince George', place: 'Prince George', family: 'interior', evidence: 'photograph', observed: [2021,2023],
    description: 'Green extruded blade in capitals.', limitations: `${estimated} Angled photograph, not overlaid.`,
    references: [source('Prince George Citizen, August 2023','https://www.princegeorgecitizen.com/local-news/city-of-prince-george-officially-replaces-ogrady-road-sign-7406612')],
    fields: [block], examples: [{ name: 'Marleau Road', block: 3000 }] },

  { id: 'vancouver-pair', label: 'Vancouver · šxʷməθkʷəy̓əmasəm Street', place: 'Vancouver', family: 'languages', evidence: 'photograph', period: [2025,null],
    description: 'The hən̓q̓əmin̓əm̓ name over a teal blade in English.', limitations: `${estimated} The lettering of the upper blade is Noto Sans.`,
    references: [source('The Tyee, June 2025','https://www.thetyee.ca/News/2025/06/24/Can-You-Tell-Me-How-Get-Street/'),source('Global News, June 2025','https://globalnews.ca/news/11252350/')],
    fields: [second('English name'),block], examples: [{ name: 'šxʷməθkʷəy̓əmasəm Street', name2: 'Musqueamview Street', block: 2600 }] },
  { id: 'ubc-vancouver', label: 'UBC Vancouver', place: 'UBC Vancouver', family: 'languages', evidence: 'photograph', period: [2018,null],
    description: 'English over a hən̓q̓əmin̓əm̓ name and its meaning.',
    limitations: `${estimated} The hən̓q̓əmin̓əm̓ line is a serif on the sign and Noto Sans here. The university’s crest and the Musqueam artwork are left out.`,
    references: [source('Global News, April 2018','https://globalnews.ca/news/4123527/ubc-unveils-first-nation-street-signs-on-point-grey-campus'),source('CBC News, April 2018','https://www.cbc.ca/1.4604918')],
    fields: [second('hən̓q̓əmin̓əm̓ name'),gloss,block],
    examples: [{ name: 'University Boulevard', name2: 'šxʷyəθəstəm', name3: 'place for traditional instruction', block: 6200 }] },
  { id: 'ubc-okanagan', label: 'UBC Okanagan', place: 'UBC Okanagan', family: 'languages', evidence: 'drawing', period: [2022,null],
    description: 'A Nsyilxcn name and its meaning over English.',
    limitations: 'Drawn from flat artwork without dimensions; the height is assumed. The university’s crest and the Syilx artwork are left out.',
    references: [source('Nsyilxcn Street Signs, UBC Okanagan','https://ok.ubc.ca/?p=39883')],
    fields: [second('Nsyilxcn name'),gloss], examples: [
      { name: 'Alumni Avenue', name2: 'np̕aƛ̕mqsts iʔ scmaʔmayaʔs', name3: 'graduated with higher learning' },
      { name: 'Discovery Avenue', name2: 'sk̕əɬpax̌əx̌num̕t', name3: 'discovery of a new idea' },
      { name: 'University Way', name2: 'nwist snmaʔmayaʔtn', name3: 'higher learning place' }] },
  { id: 'ucluelet', label: 'Ucluelet', place: 'Ucluelet', family: 'languages', evidence: 'photograph', period: [2022,null],
    description: 'A Nuučaan̓uɫ name over English on a green extruded blade.', limitations: `${estimated} Angled photograph, not overlaid.`,
    references: [source('Yuułuʔiłʔatḥ UMACUK magazine, 2023','https://www.ufn.ca/wp-content/uploads/2023/08/Umacuk-Semi-Annual-Volume-17-Issue-1-2023.pdf'),
      source('Today in BC, August 2022','https://todayinbc.com/2022/08/03/ucluelet-unveils-new-bilingual-nuu-chah-nulth-english-street-signs/')],
    fields: [second('Nuučaan̓uɫ name')], examples: [{ name: 'Peninsula Road', name2: 'y̓učkw̓anim t̓ašii' }] },
]

// From `npm run overlay`: shared ink over all ink, then the same letter by letter.
const measured: Record<string, readonly [overlap: number, letters: number]> = {
  'bc-ministry': [.31,.82], 'bc-ministry-overhead': [.79,.89], 'bc-ministry-directions': [.82,.87],
  'bc-ministry-ahead': [.83,.89], 'bc-ministry-ahead-directions': [.75,.88], 'bc-structure': [.83,.94],
  'bc-river': [.72,.93], kelowna: [.57,.89], 'kelowna-oversize': [.73,.88],
  'kelowna-advance': [.75,.88], 'kelowna-overhead': [.72,.79], 'view-royal': [.54,.76],
  'view-royal-private': [.61,.76], surrey: [.54,.8], 'ubc-okanagan': [.46,.81],
  vancouver: [.39,.8], 'vancouver-capitals': [.49,.78], kamloops: [.33,.71],
  'richmond-bc': [.59,.75], 'north-vancouver-district': [.49,.81], victoria: [.51,.7],
  'ubc-vancouver': [.39,.77],
}

export const britishColumbia: SignRegion = {
  id: 'british-columbia', name: 'British Columbia', code: 'BC', country: 'ca',
  families: [
    { id: 'provincial', label: 'Provincial highways', summary: 'Signs the ministry of transportation puts up.' },
    { id: 'mainland', label: 'Lower Mainland' },
    { id: 'island', label: 'Vancouver Island' },
    { id: 'interior', label: 'Interior and north' },
    { id: 'languages', label: 'Indigenous-language names', summary: 'Names belong to their nations. Copy them whole from the source, never re-spell or capitalise them, and ask before making a sign.' },
  ],
  formats: formats.map(f => {
    const [overlap, letters] = measured[f.id] ?? []
    return overlap === undefined || letters === undefined ? f : { ...f, match: { overlap, letters } }
  }),
  gaps: [
    { id: 'route-shields', label: 'Route shields', family: 'provincial', note: 'Provincial, Trans-Canada, Crowsnest and Yellowhead markers are documented. They are not name signs.', sources: [guide] },
    { id: 'burnaby', label: 'Burnaby', family: 'mainland', note: 'Described in text as white on green; no usable photograph was found.', sources: [source('City of Burnaby','https://www.burnaby.ca/services-and-payments/roads-and-traffic/maintenance-requests/street-signs-and-markings')] },
    { id: 'coquitlam', label: 'Coquitlam and Port Coquitlam', family: 'mainland', note: 'Green signs photographed on the shared boundary; which city owns them is not established.', sources: [commons('Westwood Street and Greene Street','Westwood_Street_and_Greene_Street.jpg')] },
    { id: 'north-vancouver-blue', label: 'District of North Vancouver · Current', family: 'mainland', note: 'A blue sign since the winter of 2020–21, known from text only.', sources: [northShore] },
    { id: 'abbotsford', label: 'Abbotsford', family: 'mainland', note: 'Only a commemorative sign was photographed, not the ordinary blade.', sources: [source('Fraser Valley News Network, July 2023','https://fraservalleynewsnetwork.com/?p=82252')] },
    { id: 'maple-ridge', label: 'Maple Ridge', family: 'mainland', note: 'Historic names above the numbered grid, described without colours or sizes.', sources: [source('Maple Ridge News, April 2012','https://www.mapleridgenews.com/community/maple-ridges-street-signs-show-haney-heritage/')] },
    { id: 'punjabi-market', label: 'Vancouver · Punjabi Market', family: 'mainland', note: 'The 1993 black blade across a yellow ring. The Punjabi lettering needs a fluent reader first.', sources: [source('BCIT News','https://bcitnews.com/reviving-the-spirit-of-the-punjabi-market/')] },
    { id: 'mainland-unseen', label: 'New Westminster, Port Moody, Delta, both Langleys, City of North Vancouver', family: 'mainland', note: 'No dependable picture or drawing was found.', sources: [] },
    { id: 'saanich', label: 'Saanich', family: 'island', note: 'The 2003 drawing gives sizes but no colour or lettering.', sources: [source('Saanich C18SS','https://www.saanich.ca/assets/Local~Government/Documents/esconC18SS.pdf')] },
    { id: 'victoria-bastion', label: 'Victoria · Bastion signs', family: 'island', note: 'Downtown’s signs before 2021, described in text only.', sources: [chek] },
    { id: 'victoria-chinatown', label: 'Victoria Chinatown', family: 'island', note: 'Red bilingual signs in decorative lettering, still to be drawn.', sources: [source('SFU Chinese-Canadian History, Victoria Chinatown','https://www.sfu.ca/chinese-canadian-history/Chinatown/Victoria%20Chinatown-Bilingual.pdf')] },
    { id: 'interior-unseen', label: 'Vernon, Penticton, Nelson, Whistler', family: 'interior', note: 'No dependable picture or drawing was found.', sources: [] },
    { id: 'haida-gwaii', label: 'Skidegate and Old Massett', family: 'languages', note: 'Copper-shaped and canoe-shaped signs are reported. Their designs belong to the communities.', sources: [] },
    { id: 'duncan', label: 'Downtown Duncan', family: 'languages', note: 'Hul’q’umi’num’ signs since 2021. Only the proposed artwork was found.', sources: [source('Victoria Buzz, January 2021','https://www.victoriabuzz.com/?p=87714')] },
  ],
}

import { britishColumbia, sectionsFor } from '../dist/index.js'
import { examples as others } from './signs.js'
import { catalogued } from './catalogued.js'

export const regions = [britishColumbia]
export const examples = [...others, ...regions.flatMap(region => catalogued(region, sectionsFor))]

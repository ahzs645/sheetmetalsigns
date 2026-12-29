import { britishColumbia, sectionsFor } from '../src/index.ts'
import { examples as others } from '../demo/signs.js'
import { catalogued } from '../demo/catalogued.js'

export const examples = [...others, ...catalogued(britishColumbia, sectionsFor)]

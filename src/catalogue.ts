import type { Sign } from './names.js'

/**
 * Sign designs as records, in the vocabulary PlateForge uses for licence plates
 * (region, family, era, period, format, gap), so a host showing both can group them
 * alike. Nothing here draws: a format's `id` is a style the renderer knows.
 */
export type Source = { title: string; url: string }

/** What a drawing was made from. It says nothing about whether the sign is still up. */
export type Evidence = 'drawing' | 'photograph' | 'text'

/** Years, inclusive. A null end is a design still being installed. */
export type Period = readonly [number, number | null]

export type Field = { key: Exclude<keyof Sign, 'green' | 'range' | 'arrow' | 'outer'>; label: string; maxLength?: number }

export type SignFormat = {
  id: string
  label: string
  /** The place that puts the sign up. */
  place: string
  family: string
  description: string
  evidence: Evidence
  /** Documented years of issue. Left out when no source gives them. */
  period?: Period
  /** Years of the photographs used, which date the photograph and not the design. */
  observed?: readonly number[]
  /** Shared ink over all ink against the reference, 0 to 1: as placed, and letter by letter. Left out where nothing could be overlaid. */
  match?: { overlap: number; letters: number }
  /** What is estimated, substituted or unknown. */
  limitations: string
  references: readonly Source[]
  /** Editable parts besides the street name. */
  fields: readonly Field[]
  examples: readonly Sign[]
}

export type Family = { id: string; label: string; summary?: string }
/** Something documented that has no drawing yet, kept so that the holes show. */
export type Gap = { id: string; label: string; family: string; note: string; sources: readonly Source[] }
export type SignRegion = {
  id: string; name: string; code: string; country: string
  families: readonly Family[]; formats: readonly SignFormat[]; gaps: readonly Gap[]
}

export type Section = Family & { formats: SignFormat[]; gaps: Gap[] }
export type SectionOptions = { family?: string; query?: string }

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()

export const formatPeriod = ([from, to]: Period) =>
  to === null ? `${from}–` : from === to ? `${from}` : `${from}–${to}`

/** Dated formats first, in order of introduction; the rest keep their written order. */
export function inOrder(formats: readonly SignFormat[]) {
  const start = (f: SignFormat) => f.period?.[0] ?? Infinity
  return [...formats].sort((a,b) => start(a) === start(b) ? 0 : start(a)-start(b))
}

/** A region's formats by family. A search hides gaps, which have nothing to show for it. */
export function sectionsFor(region: SignRegion, { family, query = '' }: SectionOptions = {}): Section[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  const found = (f: SignFormat) => {
    const text = plain([f.id,f.label,f.place,f.description,...f.examples.flatMap(s => [s.name,s.name2 ?? ''])].join(' '))
    return words.every(word => text.includes(word))
  }
  return region.families.filter(f => !family || f.id === family).map(f => ({
    ...f,
    formats: inOrder(region.formats.filter(format => format.family === f.id && found(format))),
    gaps: words.length ? [] : region.gaps.filter(gap => gap.family === f.id),
  })).filter(section => section.formats.length || section.gaps.length)
}

export function formatFor(region: SignRegion, id: string) {
  return region.formats.find(format => format.id === id)
}

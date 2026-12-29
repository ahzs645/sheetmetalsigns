// The designs of a catalogue as [id, title, signs], in the catalogue's order.
export const catalogued = (region, sectionsFor) => sectionsFor(region).flatMap(({ formats }) =>
  formats.map(({ id, label, place, examples }) => [id, place === region.name ? `${region.code} · ${label}` : label, examples]))

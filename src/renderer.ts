import { dimensions, needed, paint, svg, type Context, type Drawing, type Size } from './drawing.js'
import { load, type FontOptions } from './fonts.js'
import type { Sign } from './names.js'

/** The functions that draw a set of styles. Each package entry makes its own, so that it carries only its styles. */
export function renderer<Id extends string>(styles: Record<Id, (sign: Sign) => Drawing>) {
  const layout = (style: Id, sign: Sign) => {
    if (!sign.name.trim()) throw new RangeError('A street name is required')
    return styles[style](sign)
  }
  const fontsFor = (style: Id, sign: Sign) => needed(layout(style,sign))
  return {
    fontsFor,
    measure: (style: Id, sign: Sign) => dimensions(layout(style,sign)),
    letteringFor(style: Id, sign: Sign) {
      const families = new Set<string>()
      for (const item of layout(style,sign).items) {
        if (item.kind === 'text') families.add(item.family)
        else if (item.kind === 'path' && item.lettering) families.add(item.lettering)
        else if (item.kind === 'path' && item.clip) families.add('Drawn lettering')
      }
      return [...families]
    },
    loadFonts: (style: Id, sign: Sign, options: FontOptions) => load(fontsFor(style,sign),options),
    draw(ctx: Context, style: Id, sign: Sign, size: Size) { paint(ctx,layout(style,sign),size) },
    toSVG: (style: Id, sign: Sign) => svg(layout(style,sign)),
  }
}

import { describe, expect, it } from 'vitest'
import { EXAMPLES } from './examples'
import { isOwnParts, isOwnWork } from './ownWork'
import type { Design } from './panels'
import { emptyPartsProject } from './parts'
import { sanitiseDesign } from './storage'
import { TEMPLATES, blankDesign } from './templates'

// This decides whether picking a template asks first. Wrong one way it nags
// somebody browsing the templates; wrong the other way it loses their design.

describe('a starting point nobody has touched is not own work', () => {
  const starts: Array<[string, Design]> = [
    ['the empty box', blankDesign()],
    ...TEMPLATES.map((t): [string, Design] => [`template ${t.id}`, t.design]),
    ...EXAMPLES.map((e): [string, Design] => [`example ${e.id}`, e.design]),
  ]
  it.each(starts)('%s', (_name, design) => {
    expect(isOwnWork(design, {})).toBe(false)
    // As it comes back from storage, not only the same object.
    expect(isOwnWork(JSON.parse(JSON.stringify(design)) as Design, {})).toBe(false)
  })

  it('a note typed and cleared again leaves nothing to lose', () => {
    expect(isOwnWork(blankDesign(), { A: '', B: '  ' })).toBe(false)
  })
})

describe('any change at all makes it own work', () => {
  const base = TEMPLATES[0].design
  const changes: Array<[string, Partial<Design>]> = [
    ['name', { name: 'Garage shelf' }],
    ['width', { width: base.width + 0.5 }],
    ['depth', { depth: base.depth + 1 }],
    ['height', { height: base.height + 1 }],
    ['thickness', { thickness: 19.05 }],
    ['panels', { present: { ...base.present, top: false } }],
    ['wrap order', { order: [...base.order].reverse() }],
    ['material', { material: 'Oak' }],
    ['grain', { grained: !base.grained }],
  ]
  it.each(changes)('%s', (_name, patch) => {
    expect(isOwnWork({ ...base, ...patch }, {})).toBe(true)
  })

  it('a note on a piece', () => {
    expect(isOwnWork(base, { A: 'good face out' })).toBe(true)
  })
})

describe('text cut off half way through an emoji still gets an answer', () => {
  const base = TEMPLATES[0].design
  const long = `${'a'.repeat(119)}\u{1F528} top`

  // Loading a design keeps the first 120 characters, which splits this emoji.
  it.each(['name', 'material'] as const)('%s, as it comes back from storage', (field) => {
    const loaded = sanitiseDesign({ ...base, [field]: long })
    expect(loaded?.[field]).toBe(`${'a'.repeat(119)}\uD83D`)
    expect(isOwnWork(loaded as Design, {})).toBe(true)
  })

  it('half an emoji on its own', () => {
    expect(isOwnWork({ ...base, name: '\uDD28' }, {})).toBe(true)
  })
})

describe('a parts list', () => {
  it('is not own work as it is handed over, whatever its ids', () => {
    expect(isOwnParts(emptyPartsProject(), {})).toBe(false)
    expect(isOwnParts(JSON.parse(JSON.stringify(emptyPartsProject())), { A: ' ' })).toBe(false)
  })

  it('is own work once a piece, the name or a note changes', () => {
    const { parts, ...rest } = emptyPartsProject()
    expect(isOwnParts({ ...rest, parts: [parts[0], { ...parts[1], length: 401 }] }, {})).toBe(true)
    expect(isOwnParts({ ...rest, parts: parts.slice(1) }, {})).toBe(true)
    expect(isOwnParts({ ...rest, parts, name: 'Shelves' }, {})).toBe(true)
    expect(isOwnParts({ ...rest, parts }, { A: 'good face out' })).toBe(true)
  })
})

// Notes and banding stay with their piece when letters move, and old data keyed
// by letter is moved across once.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computeCutlist, emptyDesign, type Design } from './panels'
import { computePartsCutlist, emptyPartsProject, newPart, removePart } from './parts'
import { boxRows, panelCode, partRows } from './pieces'
import { toCsv } from './csv'
import { fromPartsFile, fromProjectFile, loadLocal, saveLocal, toProjectFile } from './storage'

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  })
})

const design = (patch: Partial<Design> = {}): Design => ({ ...emptyDesign(), ...patch })
const rowFor = (rows: ReturnType<typeof boxRows>, panel: string) => rows.types.find((r) => r.keys.includes(panel))!

describe('a box whose letters move', () => {
  it('keeps the note and banding on the same panel', () => {
    const notes = { back: 'paint this one' }
    const edging = { back: '1L' as const }
    const before = boxRows(computeCutlist(design()), notes, edging)
    // Without the top, the panels after it are lettered afresh.
    const smaller = design({ present: { ...emptyDesign().present, top: false, left: false, right: false } })
    const after = boxRows(computeCutlist(smaller), notes, edging)
    expect(rowFor(before, 'back').letter).not.toBe(rowFor(after, 'back').letter)
    expect(after.notes[rowFor(after, 'back').id]).toBe('paint this one')
    expect(after.types.filter((r) => after.notes[r.id])).toHaveLength(1)
    expect(after.types.filter((r) => after.edging[r.id])).toHaveLength(1)
  })

  it('keeps banding on the same physical edge when length and width trade places', () => {
    const wide = computeCutlist(design({ width: 900, height: 200 })).pieces.find((p) => p.panel === 'back')!
    const tall = computeCutlist(design({ width: 200, height: 900 })).pieces.find((p) => p.panel === 'back')!
    expect(wide.lengthAxis).not.toBe(tall.lengthAxis)
    const stored = panelCode(wide, '1L')
    expect(panelCode(wide, stored)).toBe('1L')
    expect(panelCode(tall, stored)).toBe('1W')
  })

  it('gives two panels of one size their own rows only while they differ', () => {
    const cutlist = computeCutlist(design())
    expect(rowFor(boxRows(cutlist, {}, {}), 'left').keys).toEqual(['left', 'right'])
    const split = boxRows(cutlist, { left: 'door side' }, {})
    expect(rowFor(split, 'left')).toMatchObject({ qty: 1, part: 'Left side' })
    expect(rowFor(split, 'right')).toMatchObject({ qty: 1, part: 'Right side' })
    expect(toCsv(split.types, 'ply', split.notes, split.edging)).toContain(',1,A,ply,along length,door side')
    // The row being typed in stays itself even when it matches the other again.
    expect(boxRows(cutlist, {}, {}, ['right']).types.filter((r) => r.letter === 'A')).toHaveLength(2)
  })
})

describe('a parts list', () => {
  it('keeps each part its own when one is added or removed before it', () => {
    const project = emptyPartsProject()
    const c = newPart(project.parts, { name: 'C' })
    const three = { ...project, parts: [...project.parts, c] }
    const rows = (p: typeof project) => {
      const list = computePartsCutlist(p)
      return toCsv(partRows(list.types, list.pieces), '', { [c.id]: 'mine' }, { [c.id]: '2L' })
        .split('\n').filter((line) => line.includes('mine'))
    }
    expect(rows(three)).toEqual([expect.stringContaining(',C,')])
    expect(rows(removePart(three, project.parts[0].id))).toEqual([expect.stringContaining(',B,')])
    expect(rows({ ...three, parts: [newPart(three.parts, { name: 'D' }), ...three.parts] })).toEqual([expect.stringContaining(',D,')])
  })
})

describe('data from before pieces had keys', () => {
  const file = (notes: object, edging?: object) =>
    JSON.stringify({ kind: 'unisim.universal-diy.design', version: 1, unit: 'mm', design: design(), notes, edging })

  it('opens an old project file, moving letters to panels', () => {
    const opened = fromProjectFile(file({ A: 'sides note', C: 'front and back' }, { A: '2L' }))!
    expect(opened.notes).toEqual({ left: 'sides note', right: 'sides note', back: 'front and back', front: 'front and back' })
    const rows = boxRows(computeCutlist(opened.design), opened.notes, opened.edging!)
    expect(rows.edging[rowFor(rows, 'left').id]).toBe('2L')
    expect(opened.lost).toBeUndefined()
  })

  it('moves it once: what is saved again is read as it is', () => {
    localStorage.setItem('unisim.diy.design.v1', file({ A: 'old' }))
    saveLocal(loadLocal()!)
    const stored = JSON.parse(localStorage.getItem('unisim.diy.design.v1')!)
    expect(stored.notes).toBeUndefined()
    expect(stored.pieceNotes).toEqual({ left: 'old', right: 'old' })
    expect(fromProjectFile(JSON.stringify(toProjectFile(loadLocal()!)))!.notes).toEqual(stored.pieceNotes)
  })

  it('says so when a letter has no piece', () => {
    expect(fromProjectFile(file({ Q: 'nowhere' }))).toMatchObject({ notes: {}, lost: true })
  })

  it('opens an old parts file, moving letters to part ids', () => {
    const project = emptyPartsProject()
    const opened = fromPartsFile(JSON.stringify({ kind: 'unisim.universal-diy.parts', version: 1, unit: 'mm', project, notes: { B: 'second' } }))!
    expect(opened.notes).toEqual({ [project.parts[1].id]: 'second' })
  })
})

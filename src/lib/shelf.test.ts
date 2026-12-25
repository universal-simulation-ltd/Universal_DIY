import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fingerprint, isOnShelf, keepOnShelf, loadShelf, parseShelf, saveShelf } from './shelf'
import { emptyPartsProject } from './parts'
import { blankDesign } from './templates'

const box = { kind: 'box' as const, data: { design: blankDesign(), unit: 'mm' as const, notes: {} } }
const parts = { kind: 'parts' as const, data: { project: emptyPartsProject(), unit: 'mm' as const, notes: {} } }

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  })
})

describe('the shelf', () => {
  it('keeps copies, newest first, and no identical copy twice', () => {
    expect(isOnShelf(box)).toBe(false)
    expect(keepOnShelf(box)).toBe(true)
    keepOnShelf(parts)
    keepOnShelf(box)
    expect(loadShelf().map((e) => e.kind)).toEqual(['parts', 'box'])
    expect(isOnShelf(box)).toBe(true)
    keepOnShelf({ ...box, data: { ...box.data, edging: { A: '2L' } } })
    expect(loadShelf()).toHaveLength(3)
  })

  it('reads the same work as the same, whatever the unit, piece ids or blank notes', () => {
    const renamed = {
      ...parts,
      data: {
        ...parts.data,
        unit: 'in' as const,
        notes: { A: '  ' },
        project: { ...parts.data.project, parts: parts.data.project.parts.map((p) => ({ ...p, id: `x${p.id}` })) },
      },
    }
    expect(fingerprint(renamed)).toBe(fingerprint(parts))
  })

  it('drops what it cannot read and survives a full store', () => {
    expect(parseShelf('nonsense')).toEqual([])
    expect(parseShelf('[null, {"id":"d1","file":{"kind":"other"}}]')).toEqual([])
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('full') } })
    expect(saveShelf([])).toBe(false)
    expect(keepOnShelf(box)).toBe(false)
  })
})

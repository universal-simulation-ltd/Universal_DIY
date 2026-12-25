// "My designs": copies of boxes and parts lists kept in this browser, beside
// the one box and one list being worked on. Each is a snapshot.
import {
  fromPartsFile, fromProjectFile, toPartsFile, toProjectFile, type Persisted, type PersistedParts,
} from './storage'

const KEY = 'unisim.diy.shelf.v1'

export type ShelfEntry =
  | { id: string; kind: 'box'; savedAt: string; data: Persisted }
  | { id: string; kind: 'parts'; savedAt: string; data: PersistedParts }

export type ShelfWork = { kind: 'box'; data: Persisted } | { kind: 'parts'; data: PersistedParts }

/** What makes two copies the same work: everything but the display unit, piece ids and blank notes. */
export function fingerprint(work: ShelfWork): string {
  const { data } = work
  const notes = Object.entries(data.notes).filter(([, n]) => n.trim() !== '').sort()
  const edging = Object.entries(data.edging ?? {}).filter(([, code]) => code).sort()
  let body: unknown
  if (work.kind === 'box') {
    const d = work.data.design
    body = [d.name, d.width, d.depth, d.height, d.thickness, d.material, d.grained, d.order, Object.entries(d.present).sort()]
  } else {
    const p = work.data.project
    const at = new Map(p.parts.map((part, i) => [part.id, i]))
    body = [
      p.name,
      p.parts.map((part) => Object.entries({ ...part, id: '' }).sort()),
      p.joints.map((j) => [at.get(j.through.part), j.through.end, at.get(j.butt.part), j.butt.end]),
    ]
  }
  return JSON.stringify([work.kind, body, notes, edging])
}

/** Read back through the same checks as a project file, dropping what fails them. */
export function parseShelf(json: string | null): ShelfEntry[] {
  let raw: unknown
  try {
    raw = JSON.parse(json ?? '[]')
  } catch {
    return []
  }
  if (!Array.isArray(raw)) return []
  const out: ShelfEntry[] = []
  for (const item of raw as Array<{ id?: unknown; savedAt?: unknown; file?: unknown } | null>) {
    if (!item || typeof item.id !== 'string') continue
    const savedAt = typeof item.savedAt === 'string' ? item.savedAt : ''
    const file = JSON.stringify(item.file ?? null)
    const box = fromProjectFile(file)
    const parts = box ? null : fromPartsFile(file)
    if (box) out.push({ id: item.id, kind: 'box', savedAt, data: box })
    else if (parts) out.push({ id: item.id, kind: 'parts', savedAt, data: parts })
  }
  return out
}

export function serialiseShelf(entries: ShelfEntry[]): string {
  return JSON.stringify(entries.map((e) => ({
    id: e.id,
    savedAt: e.savedAt,
    file: e.kind === 'box' ? toProjectFile(e.data) : toPartsFile(e.data),
  })))
}

export function loadShelf(): ShelfEntry[] {
  try {
    return parseShelf(localStorage.getItem(KEY))
  } catch {
    return []
  }
}

/** False when the browser would not store it (full, or storage turned off). */
export function saveShelf(entries: ShelfEntry[]): boolean {
  try {
    localStorage.setItem(KEY, serialiseShelf(entries))
    return true
  } catch {
    return false
  }
}

export function isOnShelf(work: ShelfWork): boolean {
  const mine = fingerprint(work)
  return loadShelf().some((e) => fingerprint(e) === mine)
}

/** Keep a copy, newest first; one identical to a kept copy is not kept twice. */
export function keepOnShelf(work: ShelfWork, now = new Date()): boolean {
  if (isOnShelf(work)) return true
  const entries = loadShelf()
  let n = entries.length + 1
  while (entries.some((e) => e.id === `d${n}`)) n++
  return saveShelf([{ ...work, id: `d${n}`, savedAt: now.toISOString() } as ShelfEntry, ...entries])
}

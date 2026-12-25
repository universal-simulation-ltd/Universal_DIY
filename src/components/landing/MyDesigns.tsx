import { useState } from 'react'
import { CONTAINER } from '../../lib/layout'
import { navigate } from '../../lib/route'
import { loadShelf, saveShelf, type ShelfEntry } from '../../lib/shelf'
import { sizeText } from '../../lib/units'
import { UNMATCHED, useDiyStore } from '../../stores/diyStore'
import { usePartsStore } from '../../stores/partsStore'
import { beforeReplacingBox, beforeReplacingParts } from '../../stores/replaceStore'
import { btnQuietSm, btnSecondarySm } from '../ui'

/** The copies kept in this browser. Nothing shows until there is one. */
export default function MyDesigns() {
  const [entries, setEntries] = useState(loadShelf)
  const [deleted, setDeleted] = useState<{ entry: ShelfEntry; at: number } | null>(null)
  const mmDecimals = useDiyStore((s) => s.mmDecimals)

  if (!entries.length && !deleted) return null

  const nameOf = (e: ShelfEntry) =>
    (e.kind === 'box' ? e.data.design.name : e.data.project.name) || (e.kind === 'box' ? 'Untitled box' : 'Untitled cut')
  const sizeOf = (e: ShelfEntry) => {
    if (e.kind === 'box') return sizeText(e.data.design, e.data.unit, mmDecimals)
    const n = e.data.project.parts.length
    return `Parts list, ${n} ${n === 1 ? 'piece' : 'pieces'}`
  }

  function open(e: ShelfEntry) {
    if (e.kind === 'box') {
      const { design, unit, notes, edging } = e.data
      beforeReplacingBox(() => {
        useDiyStore.getState().replace(design, unit, notes, edging)
        if (e.data.lost) useDiyStore.getState().setNotice(UNMATCHED)
        navigate('cutlist')
      })
    } else {
      const { project, unit, notes, edging } = e.data
      beforeReplacingParts(() => {
        usePartsStore.getState().replace(project, unit, notes, edging)
        if (e.data.lost) usePartsStore.getState().setNotice(UNMATCHED)
        navigate('parts')
      })
    }
  }

  function remove(entry: ShelfEntry) {
    // Read afresh: another tab may have kept something since this page loaded.
    const now = loadShelf()
    const at = now.findIndex((e) => e.id === entry.id)
    const next = now.filter((e) => e.id !== entry.id)
    saveShelf(next)
    setEntries(next)
    setDeleted({ entry, at: Math.max(0, at) })
  }

  function undo() {
    if (!deleted) return
    const next = loadShelf()
    next.splice(deleted.at, 0, deleted.entry)
    saveShelf(next)
    setEntries(next)
    setDeleted(null)
  }

  return (
    <section className={`${CONTAINER} pt-8 sm:pt-10`} data-testid="my-designs">
      <h2 className="text-lg sm:text-xl font-semibold text-slate-900">My designs</h2>
      <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {entries.map((e) => (
          <li key={e.id} className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-sm font-semibold text-slate-900 break-words">{nameOf(e)}</p>
            <p className="tnum text-xs text-slate-600">{sizeOf(e)}</p>
            <p className="text-[11px] text-slate-500">Kept {new Date(e.savedAt).toLocaleDateString('en-GB')}</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => open(e)} className={btnSecondarySm} aria-label={`Open ${nameOf(e)}`}>
                Open
              </button>
              <button type="button" onClick={() => remove(e)} className={btnQuietSm} aria-label={`Delete ${nameOf(e)}`}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      {deleted && (
        <p role="status" className="mt-2 text-sm text-slate-600">
          Deleted {nameOf(deleted.entry)}.{' '}
          <button type="button" onClick={undo} className="font-medium text-amber-800 underline underline-offset-2">
            Undo
          </button>
        </p>
      )}
    </section>
  )
}

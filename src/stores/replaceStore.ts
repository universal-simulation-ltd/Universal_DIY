import { create } from 'zustand'
import { isOwnParts, isOwnWork } from '../lib/ownWork'
import { isOnShelf, keepOnShelf, type ShelfWork } from '../lib/shelf'
import { loadLocal, loadLocalParts } from '../lib/storage'
import { sizeText } from '../lib/units'
import { useDiyStore } from './diyStore'
import { usePartsStore } from './partsStore'

/** What is waiting for an answer: the work that would go, and what to do instead. */
interface Asking {
  name: string
  /** Shown in brackets, so somebody can tell which design it is. */
  size: string
  go: () => void
  /** Keep a copy of everything that would go; false if the browser would not. */
  keep: () => boolean
}

/**
 * The question asked before anything replaces work that exists nowhere else.
 * App.tsx mounts the one dialog, because the askers are all over the place: the
 * landing page, the menu, and "Open project" on both pages.
 */
export const useReplaceStore = create<{ asking: Asking | null; close: () => void }>((set) => ({
  asking: null,
  close: () => set({ asking: null }),
}))

const keepAll = (losing: ShelfWork[]) => () => losing.map((work) => keepOnShelf(work)).every(Boolean)

/** Run `go`, asking first if it would lose a box somebody has worked on. */
export function beforeReplacingBox(go: () => void) {
  const { design, notes, edging, unit, mmDecimals } = useDiyStore.getState()
  // Both copies, because they can differ: another tab may have saved a
  // different box since this page loaded, and a full browser store leaves the
  // latest edits on screen only. The saved one is named first. A copy already
  // in My designs would not be lost.
  const losing = [loadLocal(), { design, notes, edging, unit }]
    .flatMap((data) => (data ? [{ kind: 'box' as const, data }] : []))
    .filter((work) => isOwnWork(work.data.design, work.data.notes, work.data.edging) && !isOnShelf(work))
  const first = losing[0]?.data.design
  if (!first) return go()
  useReplaceStore.setState({
    asking: { name: first.name || 'your box', size: sizeText(first, unit, mmDecimals), go, keep: keepAll(losing) },
  })
}

/** The same for the parts list, which is kept separately from the box. */
export function beforeReplacingParts(go: () => void) {
  const { project, notes, edging, unit } = usePartsStore.getState()
  const losing = [loadLocalParts(), { project, notes, edging, unit }]
    .flatMap((data) => (data ? [{ kind: 'parts' as const, data }] : []))
    .filter((work) => isOwnParts(work.data.project, work.data.notes, work.data.edging) && !isOnShelf(work))
  const first = losing[0]?.data.project
  if (!first) return go()
  const n = first.parts.length
  useReplaceStore.setState({
    asking: { name: first.name || 'your parts list', size: `${n} ${n === 1 ? 'piece' : 'pieces'}`, go, keep: keepAll(losing) },
  })
}

import { create } from 'zustand'
import { isOwnParts, isOwnWork } from '../lib/ownWork'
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

/** Run `go`, asking first if it would lose a box somebody has worked on. */
export function beforeReplacingBox(go: () => void) {
  const { design, notes, unit, mmDecimals } = useDiyStore.getState()
  // Both copies, because they can differ: another tab may have saved a
  // different box since this page loaded, and a full browser store leaves the
  // latest edits on screen only. The saved one is named first.
  const losing = [loadLocal(), { design, notes }]
    .find((copy) => copy !== null && isOwnWork(copy.design, copy.notes))?.design
  if (!losing) return go()
  useReplaceStore.setState({
    asking: { name: losing.name || 'your box', size: sizeText(losing, unit, mmDecimals), go },
  })
}

/** The same for the parts list, which is kept separately from the box. */
export function beforeReplacingParts(go: () => void) {
  const losing = [loadLocalParts(), usePartsStore.getState()]
    .find((copy) => copy !== null && isOwnParts(copy.project, copy.notes))?.project
  if (!losing) return go()
  const n = losing.parts.length
  useReplaceStore.setState({
    asking: { name: losing.name || 'your parts list', size: `${n} ${n === 1 ? 'piece' : 'pieces'}`, go },
  })
}

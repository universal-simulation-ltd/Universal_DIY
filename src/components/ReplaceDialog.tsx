import { useEffect, useId, useRef, useState } from 'react'
import { btnPrimary, btnSecondary } from './ui'

/**
 * Asked before something replaces a design somebody has worked on. The app keeps
 * one box and one parts list at a time, so there is no getting the old one back.
 *
 * A native `<dialog>`: the browser holds focus inside it, closes it on Escape
 * and returns focus to whatever opened it.
 */
export default function ReplaceDialog({ name, size, onKeep, onReplace, onCancel }: {
  name: string
  size: string
  /** Keep a copy in My designs, then replace; false if it could not be kept. */
  onKeep: () => boolean
  onReplace: () => void
  onCancel: () => void
}) {
  const titleId = useId()
  const bodyId = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [full, setFull] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    cancelRef.current?.focus()
  }, [])

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onClose={onCancel}
      className="no-print m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-black/60"
    >
      <h2 id={titleId} className="text-base font-semibold break-words">Replace {name}?</h2>
      <p id={bodyId} className="mt-2 text-sm text-slate-600">
        Your design ({size}) is not in My designs, so replacing it would lose it.
      </p>
      {full && <p role="alert" className="mt-2 text-sm text-red-700">This browser would not store a copy. Press Cancel and save it as a file instead.</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={(e) => { if (e.detail < 2 && !onKeep()) setFull(true) }}
          className={btnPrimary}
        >
          Keep a copy and replace
        </button>
        <button
          type="button"
          // The second half of a double click on a card can land here, and that
          // is not an answer.
          onClick={(e) => { if (e.detail < 2) onReplace() }}
          className={btnSecondary}
        >
          Replace
        </button>
        <button ref={cancelRef} type="button" onClick={() => ref.current?.close()} className={btnSecondary}>
          Cancel
        </button>
      </div>
    </dialog>
  )
}

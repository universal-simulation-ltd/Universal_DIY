import { useEffect, useId, useRef } from 'react'
import { btnSecondary } from './ui'

/**
 * Asked before something replaces a design somebody has worked on. The app keeps
 * one box and one parts list at a time, so there is no getting the old one back.
 *
 * A native `<dialog>`: the browser holds focus inside it, closes it on Escape
 * and returns focus to whatever opened it.
 */
export default function ReplaceDialog({ name, size, onReplace, onCancel }: {
  name: string
  size: string
  onReplace: () => void
  onCancel: () => void
}) {
  const titleId = useId()
  const bodyId = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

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
        Your design ({size}) will be lost. To keep it, press Cancel and save it first.
      </p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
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

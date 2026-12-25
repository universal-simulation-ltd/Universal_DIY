import { useState } from 'react'
import { fingerprint, keepOnShelf, type ShelfWork } from '../lib/shelf'
import { Key, SaveIcon, btnSecondary } from './ui'

/** Keep a copy of what is on screen in My designs (listed on the front page). */
export default function KeepButton({ work }: { work: ShelfWork }) {
  const [kept, setKept] = useState<{ what: string; ok: boolean } | null>(null)
  const what = fingerprint(work)
  const now = kept?.what === what ? kept : null
  return (
    <>
      <button type="button" data-testid="keep-design" onClick={() => setKept({ what, ok: keepOnShelf(work) })} className={btnSecondary}>
        <Key><SaveIcon /></Key>
        {now?.ok ? 'Kept in My designs' : 'Keep in My designs'}
      </button>
      {now && !now.ok && (
        <span role="alert" className="self-center text-xs text-red-600">
          This browser would not store it. Save the project as a file instead.
        </span>
      )}
    </>
  )
}

import { useState } from 'react'
import { useFileDrop, useRevealOnOpen } from '@unisim/sdk'
import { downloadCsv, safeFilename, toCsv } from '../../lib/csv'
import { estimateSheets } from '../../lib/materials'
import { buildShareUrl } from '../../lib/share'
import { downloadJson, fromProjectFile, toProjectFile } from '../../lib/storage'
import type { Cutlist, Design } from '../../lib/panels'
import { boxRows } from '../../lib/pieces'
import { UNMATCHED, useDiyStore } from '../../stores/diyStore'
import { beforeReplacingBox } from '../../stores/replaceStore'
import { useSheet } from '../../stores/sheetStore'
import KeepButton from '../KeepButton'
import { Key, OpenIcon, PrintIcon, SaveIcon, btnPrimary, btnSecondary } from '../ui'

export default function Exports({ design, cutlist }: { design: Design; cutlist: Cutlist }) {
  const unit = useDiyStore((s) => s.unit)
  const notes = useDiyStore((s) => s.notes)
  const edging = useDiyStore((s) => s.edging)
  const replace = useDiyStore((s) => s.replace)
  const [shareUrl, setShareUrl] = useState('')
  const [loadError, setLoadError] = useState('')
  const revealShareRef = useRevealOnOpen()

  // "Open project" is one button in a row of them, so the SDK hook is here for
  // its input mechanics rather than a drop target.
  const projectPicker = useFileDrop({
    onFiles: (files) => { void openProject(files[0]) },
    accept: '.json,application/json',
    multiple: false,
    clickToBrowse: false,
  })

  async function openProject(file: File | undefined) {
    if (!file) return
    const loaded = fromProjectFile(await file.text())
    if (!loaded) return setLoadError('That is not a Universal DIY project file, or it has been damaged.')
    setLoadError('')
    beforeReplacingBox(() => {
      replace(loaded.design, loaded.unit, loaded.notes, loaded.edging)
      if (loaded.lost) useDiyStore.getState().setNotice(UNMATCHED)
    })
  }

  const stem = safeFilename(design.name)
  // The same sheet the cutting plan is laid out on — one picker, up there with
  // the drawing it changes, rather than two that have to be kept in step.
  const sheet = useSheet()
  const estimate = estimateSheets(cutlist.totalArea, cutlist.types.map((t) => ({
    label: t.letter,
    length: t.length,
    width: t.width,
  })), sheet)

  return (
    <section className="no-print rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
      <h2 className="text-sm font-semibold text-slate-900 mb-3">Take it to the workshop</h2>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => window.print()}
          className={btnPrimary}
        >
          <Key><PrintIcon /></Key>
          Print / Save as PDF
        </button>

        <button
          type="button"
          data-testid="download-csv"
          onClick={() => {
            const rows = boxRows(cutlist, notes, edging)
            downloadCsv(toCsv(rows.types, design.material, rows.notes, rows.edging), `${stem}-cutlist.csv`)
          }}
          className={btnSecondary}
        >
          Download CSV
        </button>

        <KeepButton work={{ kind: 'box', data: { design, unit, notes, edging } }} />

        <button
          type="button"
          onClick={() => downloadJson(toProjectFile({ design, unit, notes, edging }), `${stem}.unidiy.json`)}
          className={btnSecondary}
        >
          <Key><SaveIcon /></Key>
          Save project
        </button>

        <button
          type="button"
          onClick={projectPicker.open}
          className={btnSecondary}
        >
          <Key><OpenIcon /></Key>
          Open project
        </button>
        <input {...projectPicker.inputProps} className="hidden" />

        <button
          type="button"
          onClick={() => {
            const url = buildShareUrl({ design, unit })
            setShareUrl(url)
            window.history.replaceState(null, '', url)
            void navigator.clipboard?.writeText(url).catch(() => undefined)
          }}
          className={btnSecondary}
        >
          Copy link to this design
        </button>
      </div>

      {loadError && <p className="mt-2 text-xs text-red-600">{loadError}</p>}

      {shareUrl && (
        <div ref={revealShareRef} className="mt-3">
          <label htmlFor="share-url" className="block text-xs text-slate-600 mb-1">
            The whole design is in the link — nothing is stored on a server.
          </label>
          <input
            id="share-url"
            readOnly
            value={shareUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
          />
        </div>
      )}

      <p className="mt-3 text-xs text-slate-600">
        The CSV is <code className="text-[11px]">Length,Width,Qty,Label,Material,Grain,Notes</code> in
        millimetres — the column order that pastes straight into cutlistoptimizer or OptiCutter. The
        cutting plan above does the same job here, but if you already have a tool you trust, the
        sizes go into it in one paste.
      </p>

      <div className="mt-4 border-t border-slate-200 pt-3">
        <h3 className="text-sm font-semibold text-slate-900 mb-2">The rough area check</h3>
        <p className="text-sm text-slate-800">
          <span className="tnum font-semibold">{estimate.areaM2.toFixed(2)} m²</span> of panel —
          about <span className="tnum font-semibold">{estimate.sheets}</span>{' '}
          {estimate.sheets === 1 ? 'sheet' : 'sheets'} of {sheet.label}.
        </p>
        {/* The shopping question and the packing question are still different
            questions, and this one must never be allowed to masquerade as a
            layout — least of all now there is a real one on the same page. Both
            are shown, labelled, and the plan is the one to buy against.
            Rendered verbatim. */}
        <p className="mt-2 text-xs text-slate-500">
          {estimate.caveat} The cutting plan above is the number to buy against — it is a real
          layout, so it knows about the blade, the trim and the grain. Expect this figure to be the
          optimistic one.
        </p>
        {estimate.oversize.length > 0 && (
          <p className="mt-1 text-xs text-red-700">
            {estimate.oversize.join(', ')} will not fit on a {sheet.label} sheet at any rotation.
          </p>
        )}
      </div>
    </section>
  )
}

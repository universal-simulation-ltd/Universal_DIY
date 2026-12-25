import { useState } from 'react'
import { useFileDrop } from '@unisim/sdk'
import { downloadCsv, safeFilename, toCsv } from '../../lib/csv'
import { estimateSheets } from '../../lib/materials'
import { type PartsCutlist, type PartsProject } from '../../lib/parts'
import { downloadJson, fromPartsFile, toPartsFile } from '../../lib/storage'
import { areaM2 } from '../../lib/units'
import { partRows } from '../../lib/pieces'
import { UNMATCHED } from '../../stores/diyStore'
import { usePartsStore } from '../../stores/partsStore'
import { beforeReplacingParts } from '../../stores/replaceStore'
import { useSheet } from '../../stores/sheetStore'
import KeepButton from '../KeepButton'
import { Key, OpenIcon, PrintIcon, SaveIcon, btnPrimary, btnSecondary } from '../ui'

/**
 * Take-it-to-the-workshop, for a free parts list.
 *
 * The CSV is the same exporter and the same column order as the box page —
 * an importer cannot tell which page a file came from and should not have to —
 * with each row carrying its own material, since this list may mix stock.
 *
 * There is no "copy link to this design" here, and that is a real gap rather
 * than an oversight: a box is a dozen numbers and fits in a URL, while a parts
 * list is unbounded. Save the project file instead. Said out loud below rather
 * than left as a button somebody hunts for.
 */
export default function PartsExports({ project, cutlist }: { project: PartsProject; cutlist: PartsCutlist }) {
  const unit = usePartsStore((s) => s.unit)
  const notes = usePartsStore((s) => s.notes)
  const edging = usePartsStore((s) => s.edging)
  const replace = usePartsStore((s) => s.replace)
  const [loadError, setLoadError] = useState('')

  // Same picker shape as the box page's Exports panel — SDK input mechanics,
  // no drop target, one button.
  const projectPicker = useFileDrop({
    onFiles: (files) => { void openProject(files[0]) },
    accept: '.json,application/json',
    multiple: false,
    clickToBrowse: false,
  })

  async function openProject(file: File | undefined) {
    if (!file) return
    const loaded = fromPartsFile(await file.text())
    if (!loaded) {
      return setLoadError('That is not a Universal DIY parts list, or it has been damaged. A saved box is a different file — open that on the box page.')
    }
    setLoadError('')
    beforeReplacingParts(() => {
      replace(loaded.project, loaded.unit, loaded.notes, loaded.edging)
      if (loaded.lost) usePartsStore.getState().setNotice(UNMATCHED)
    })
  }

  const stem = safeFilename(project.name, 'cut')
  const sheet = useSheet()
  const estimate = estimateSheets(
    cutlist.totalArea,
    cutlist.types.map((t) => ({ label: t.letter, length: t.length, width: t.width })),
    sheet,
  )

  // The estimate is area-based, so a list mixing 18 mm ply and 12 mm MDF would
  // otherwise quietly quote it as one pile of sheets. Two thicknesses is two
  // shopping lists, and the number below cannot tell them apart.
  const stocks = [...new Set(cutlist.types.map((t) => `${t.material} · ${t.thickness}`))]

  return (
    <section className="no-print rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
      <h2 className="mb-3 text-sm font-semibold text-slate-900">Take it to the workshop</h2>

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
          data-testid="download-parts-csv"
          onClick={() => downloadCsv(toCsv(partRows(cutlist.types, cutlist.pieces), '', notes, edging), `${stem}-cutlist.csv`)}
          className={btnSecondary}
        >
          Download CSV
        </button>

        <KeepButton work={{ kind: 'parts', data: { project, unit, notes, edging } }} />

        <button
          type="button"
          onClick={() => downloadJson(toPartsFile({ project, unit, notes, edging }), `${stem}.unidiy-parts.json`)}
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
      </div>

      {loadError && <p className="mt-2 text-xs text-red-600">{loadError}</p>}

      <p className="mt-3 text-xs text-slate-600">
        The CSV is <code className="text-[11px]">Length,Width,Qty,Label,Material,Grain,Notes</code> in
        millimetres — the column order that pastes straight into cutlistoptimizer or OptiCutter.
        There is no share link on this page: a parts list has no length limit, so it goes in a file
        rather than a URL.
      </p>

      <div className="mt-4 border-t border-slate-200 pt-3">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">The rough area check</h3>
        <p className="text-sm text-slate-800">
          <span className="tnum font-semibold">{areaM2(cutlist.totalArea).toFixed(2)} m²</span> of panel —
          about <span className="tnum font-semibold">{estimate.sheets}</span>{' '}
          {estimate.sheets === 1 ? 'sheet' : 'sheets'} of {sheet.label}.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          {estimate.caveat} The cutting plan above is the number to buy against — it is a real
          layout, and unlike this figure it splits the list by material. Expect this one to be the
          optimistic one.
        </p>

        {stocks.length > 1 && (
          <p className="mt-1 text-xs text-amber-800">
            This list mixes {stocks.length} stocks ({stocks.join(', ')}). The figure above adds all
            of their areas together, which is not a thing you can buy — the cutting plan does one
            sheet count per stock, which is.
          </p>
        )}

        {estimate.oversize.length > 0 && (
          <p className="mt-1 text-xs text-red-700">
            {estimate.oversize.join(', ')} will not fit on a {sheet.label} sheet at any rotation.
          </p>
        )}

        {cutlist.groups.length > 1 && (
          <ul className="mt-2 space-y-0.5 text-xs text-slate-600">
            {cutlist.groups.map((g) => (
              <li key={g.project}>
                <span className="text-slate-800">{g.project}</span>:{' '}
                <span className="tnum">{areaM2(g.area).toFixed(2)} m²</span> over {g.pieces}{' '}
                {g.pieces === 1 ? 'piece' : 'pieces'}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

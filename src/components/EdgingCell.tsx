import { EDGING, edgingLabel, type EdgingCode } from '../lib/edging'

/** One row's banded edges: a picker on screen, words on paper. */
export default function EdgingCell({ letter, value, onChange }: {
  letter: string
  value: EdgingCode | undefined
  onChange: (code: EdgingCode) => void
}) {
  return (
    <td className="py-2 pr-2">
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value as EdgingCode)}
        aria-label={`Edging for piece ${letter}`}
        className="no-print rounded border border-slate-200 bg-white px-1 py-1 text-xs text-slate-800 outline-none focus:border-amber-500"
      >
        {Object.entries(EDGING).map(([code, { label }]) => (
          <option key={code} value={code}>{label}</option>
        ))}
      </select>
      <span className="print-only text-xs">{value ? edgingLabel(value) : ''}</span>
    </td>
  )
}

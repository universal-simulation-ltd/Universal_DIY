/** What just happened to a piece's note or edging, until it is put away. */
export default function PieceNotice({ text, onClose }: { text: string | null; onClose: () => void }) {
  if (!text) return null
  return (
    <div role="status" className="no-print fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-md items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 shadow-lg sm:bottom-4">
      <span className="flex-1">{text}</span>
      <button type="button" onClick={onClose} aria-label="Close" className="px-1 text-amber-900">✕</button>
    </div>
  )
}

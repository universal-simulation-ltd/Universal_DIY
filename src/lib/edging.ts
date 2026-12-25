// Edge banding: which edges of each cut size get tape or a lipping. It changes
// no cut size; it is carried on the cut list, and its total length is counted.
//
// Notes and banding belong to a PIECE (a box's panel, a part's own id), never to
// its letter: letters move when sizes change.

/** `l` length edges and `w` width edges banded, as a short code. '' is none. */
export const EDGING = {
  '': { l: 0, w: 0, label: 'None' },
  '1L': { l: 1, w: 0, label: '1 length' },
  '2L': { l: 2, w: 0, label: '2 lengths' },
  '1W': { l: 0, w: 1, label: '1 width' },
  '2W': { l: 0, w: 2, label: '2 widths' },
  '1L1W': { l: 1, w: 1, label: '1 length, 1 width' },
  '2L1W': { l: 2, w: 1, label: '2 lengths, 1 width' },
  '1L2W': { l: 1, w: 2, label: '1 length, 2 widths' },
  '2L2W': { l: 2, w: 2, label: 'All 4' },
} as const

export type EdgingCode = keyof typeof EDGING
/** By piece: a box's panel id, or a part's id. */
export type Edging = Record<string, EdgingCode>

const SWAPPED: Record<EdgingCode, EdgingCode> = {
  '': '', '1L': '1W', '2L': '2W', '1W': '1L', '2W': '2L', '1L1W': '1L1W', '2L1W': '1L2W', '1L2W': '2L1W', '2L2W': '2L2W',
}

/** The same edges when "length" and "width" trade places. */
export const swapCode = (code: EdgingCode): EdgingCode => SWAPPED[code]

/** Keep only codes this app knows: a file or storage cannot put anything else in. */
export function sanitiseEdging(input: unknown): Edging {
  const out: Edging = {}
  if (!input || typeof input !== 'object') return out
  for (const [letter, code] of Object.entries(input)) {
    if (typeof code === 'string' && code !== '' && Object.prototype.hasOwnProperty.call(EDGING, code)) {
      out[letter] = code as EdgingCode
    }
  }
  return out
}

export function edgingLabel(code: EdgingCode | undefined): string {
  return EDGING[code ?? ''].label
}

/** The length of banding the whole list needs, in mm. */
export function edgingLength(
  types: ReadonlyArray<{ letter: string; id?: string; length: number; width: number; qty: number }>,
  edging: Edging,
): number {
  return types.reduce((sum, t) => {
    const { l, w } = EDGING[edging[t.id ?? t.letter] ?? '']
    return sum + t.qty * (l * t.length + w * t.width)
  }, 0)
}

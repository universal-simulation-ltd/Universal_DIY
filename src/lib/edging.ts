// Edge banding: which edges of each cut size get tape or a lipping. It changes
// no cut size; it is carried on the cut list, and its total length is counted.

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
/** By piece letter, like the notes. */
export type Edging = Record<string, EdgingCode>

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
  types: ReadonlyArray<{ letter: string; length: number; width: number; qty: number }>,
  edging: Edging,
): number {
  return types.reduce((sum, t) => {
    const { l, w } = EDGING[edging[t.letter] ?? '']
    return sum + t.qty * (l * t.length + w * t.width)
  }, 0)
}

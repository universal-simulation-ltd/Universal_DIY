// Notes and edge banding are kept against the piece they are about. For a box
// that is the panel; its banding is stored in the panel's own frame (its two
// face axes in x, y, z order), because which of them is the "length" changes
// with the sizes.
import { swapCode, type Edging, type EdgingCode } from './edging'
import { letterFor, type PartsProject } from './parts'
import { PANEL_NAMES, computeCutlist, faceAxes, type Cutlist, type Design, type Piece, type PieceType } from './panels'

/** `code` turned between this piece's length/width and its panel's fixed frame (its own inverse). */
export function panelCode(piece: Pick<Piece, 'normal' | 'lengthAxis'>, code: EdgingCode): EdgingCode {
  return piece.lengthAxis === faceAxes(piece.normal)[0] ? code : swapCode(code)
}

/** A cut-list row: a piece type, or the part of one whose note and banding agree. */
export type Row = PieceType & { id: string; keys: string[] }

export interface Rows {
  types: Row[]
  /** By row id, for the table, the CSV and the banding total. */
  notes: Record<string, string>
  edging: Edging
}

/**
 * The box's rows. Two panels of one size share a row only while their note and
 * banding agree; `holding` (the row being typed in) never merges with another.
 */
export function boxRows(cutlist: Cutlist, notes: Record<string, string>, edging: Edging, holding: readonly string[] = []): Rows {
  const out: Rows = { types: [], notes: {}, edging: {} }
  for (const type of cutlist.types) {
    const groups = new Map<string, { pieces: Piece[]; note: string; code: EdgingCode }>()
    for (const piece of cutlist.pieces.filter((p) => p.typeLetter === type.letter)) {
      const note = notes[piece.panel] ?? ''
      const code = panelCode(piece, edging[piece.panel] ?? '')
      const key = JSON.stringify([note, code, holding.includes(piece.panel)])
      const group = groups.get(key)
      if (group) group.pieces.push(piece)
      else groups.set(key, { pieces: [piece], note, code })
    }
    for (const { pieces, note, code } of groups.values()) {
      const id = pieces[0].panel
      out.types.push({
        ...type,
        id,
        keys: pieces.map((p) => p.panel),
        part: pieces.length === 1 ? PANEL_NAMES[id] : type.part,
        qty: pieces.length,
        labels: pieces.map((p) => p.label),
      })
      out.notes[id] = note
      if (code) out.edging[id] = code
    }
  }
  return out
}

/** A parts list has one row per part, so each row is its part's id. */
export function partRows(types: readonly PieceType[], pieces: ReadonlyArray<{ id: string; typeLetter: string }>): Row[] {
  return types.map((type) => {
    const id = pieces.find((p) => p.typeLetter === type.letter)!.id
    return { ...type, id, keys: [id] }
  })
}

export interface Moved {
  notes: Record<string, string>
  edging: Edging
  /** Something written against a letter had no piece to go to. */
  lost: boolean
}

/** Before pieces had their own keys, both were kept by letter: move them across. */
function move(
  notes: Record<string, string>,
  edging: Edging,
  targets: ReadonlyArray<{ letter: string; key: string; code: (c: EdgingCode) => EdgingCode }>,
): Moved {
  const out: Moved = { notes: {}, edging: {}, lost: false }
  for (const { letter, key, code } of targets) {
    if (notes[letter]?.trim()) out.notes[key] = notes[letter]
    if (edging[letter]) out.edging[key] = code(edging[letter])
  }
  const letters = new Set(targets.map((t) => t.letter))
  out.lost = [...Object.entries(notes), ...Object.entries(edging)].some(([l, v]) => v.trim() !== '' && !letters.has(l))
  return out
}

export function moveBoxLetters(design: Design, notes: Record<string, string>, edging: Edging): Moved {
  return move(notes, edging, computeCutlist(design).pieces.map((p) => ({
    letter: p.typeLetter,
    key: p.panel,
    code: (c) => panelCode(p, c),
  })))
}

export function movePartLetters(project: PartsProject, notes: Record<string, string>, edging: Edging): Moved {
  return move(notes, edging, project.parts.map((p, i) => ({ letter: letterFor(i), key: p.id, code: (c) => c })))
}

import type { Edging } from './edging'
import { EXAMPLES } from './examples'
import type { Design } from './panels'
import { emptyPartsProject, type PartsProject } from './parts'
import { encodeShare } from './share'
import { TEMPLATES, blankDesign } from './templates'

/**
 * The share encoding, used as a fingerprint: it already covers every field of a
 * design, so a new field cannot be added to one and forgotten in the other. The
 * unit is fixed because it is a display choice, not part of the box.
 *
 * Null when the design cannot be encoded: a name or material cut off half way
 * through an emoji makes the encoder throw.
 */
function fingerprint(design: Design): string | null {
  try {
    return encodeShare({ design, unit: 'mm' })
  } catch {
    return null
  }
}

/**
 * Has somebody put work into this design, or is it a starting point exactly as
 * the app handed it over?
 *
 * Asked before a template replaces it. A starting point can be had again with
 * one click, so replacing one needs no question; anything else exists nowhere
 * but here. Compared by content rather than by a "changed" flag, because the
 * design outlives the page that would have been holding the flag.
 */
export function isOwnWork(design: Design, notes: Record<string, string>, edging: Edging = {}): boolean {
  if (Object.values(edging).some(Boolean)) return true
  if (Object.values(notes).some((note) => note.trim() !== '')) return true
  const mine = fingerprint(design)
  // Every starting point encodes cleanly, so this is not one of them.
  if (mine === null) return true
  return ![blankDesign(), ...TEMPLATES.map((t) => t.design), ...EXAMPLES.map((e) => e.design)]
    .some((start) => fingerprint(start) === mine)
}

/** The same question of a parts list, whose only starting point is the two-piece one. */
export function isOwnParts(project: PartsProject, notes: Record<string, string>, edging: Edging = {}): boolean {
  if (Object.values(edging).some(Boolean)) return true
  if (Object.values(notes).some((note) => note.trim() !== '')) return true
  // Ids are made afresh for every list, so they say nothing about the work.
  const content = (p: PartsProject) =>
    JSON.stringify([p.name, p.joints.length, p.parts.map((part) => Object.entries({ ...part, id: '' }).sort())])
  return content(project) !== content(emptyPartsProject())
}

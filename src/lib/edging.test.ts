import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'
import { edgingLength, sanitiseEdging } from './edging'

const types = [{ letter: 'A', length: 600, width: 300, qty: 2 }]

describe('edge banding', () => {
  it('counts the banded length', () => {
    expect(edgingLength(types, { A: '2L1W' })).toBe(2 * (2 * 600 + 300))
    expect(edgingLength(types, {})).toBe(0)
  })

  it('keeps only codes it knows', () => {
    expect(sanitiseEdging({ A: '1L', B: 'toString', C: 3, D: '' })).toEqual({ A: '1L' })
  })

  it('adds a CSV column only when an edge is banded', () => {
    const rows = [{ ...types[0], thickness: 18, grain: 'length', part: 'Side', labels: ['A1', 'A2'] }] as unknown as Parameters<typeof toCsv>[0]
    expect(toCsv(rows, 'ply')).toBe('Length,Width,Qty,Label,Material,Grain,Notes\n600,300,2,A,ply,length,\n')
    expect(toCsv(rows, 'ply', {}, { A: '2L2W' })).toContain('Notes,Edging\n600,300,2,A,ply,length,,All 4\n')
  })
})

import { describe, expect, it } from 'vitest'
import { beginSubstep, freshCombo, paddleReset, scoreBrick } from '../src/client/combo.ts'
describe('browser combo scoring', () => {
  it('shares a capped multiplier and tracks max combo', () => { const state=freshCombo(); expect(scoreBrick(state,1,100)).toBe(100); expect(scoreBrick(state,2,100)).toBe(200); expect(scoreBrick(state,3,100)).toBe(300); scoreBrick(state,4,100); expect(scoreBrick(state,5,100)).toBe(500); expect(scoreBrick(state,6,100)).toBe(500); expect(state.combo).toBe(5); expect(state.maxCombo).toBe(5) })
  it('deduplicates brick damage per substep across balls', () => { const state=freshCombo(); expect(scoreBrick(state,7,100)).toBe(100); expect(scoreBrick(state,7,100)).toBe(0); beginSubstep(state); expect(scoreBrick(state,7,100)).toBe(200) })
  it('resets on paddle contact and saturates score safely', () => { const state=freshCombo(); scoreBrick(state,1,100); paddleReset(state); expect(state.combo).toBe(1); state.score=Number.MAX_SAFE_INTEGER-10; expect(scoreBrick(state,2,100)).toBe(10); expect(state.score).toBe(Number.MAX_SAFE_INTEGER) })
})

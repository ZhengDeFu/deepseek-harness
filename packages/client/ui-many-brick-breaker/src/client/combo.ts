export type ComboState = { combo: number; maxCombo: number; score: number; substepHits: Set<number> }
export const freshCombo = (): ComboState => ({ combo: 1, maxCombo: 1, score: 0, substepHits: new Set() })
export function beginSubstep(state: ComboState): void { state.substepHits.clear() }
export function scoreBrick(state: ComboState, brickId: number, baseScore: number): number {
  if (!Number.isFinite(baseScore) || baseScore < 0 || state.substepHits.has(brickId)) return 0
  state.substepHits.add(brickId)
  const award = Math.min(Number.MAX_SAFE_INTEGER - state.score, Math.floor(baseScore * state.combo))
  state.score += award; state.combo = Math.min(5, state.combo + 1); state.maxCombo = Math.max(state.maxCombo, state.combo)
  return award
}
export function paddleReset(state: ComboState): void { state.combo = 1 }

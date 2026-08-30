/* oxlint-disable @stylistic/max-len -- compact completion value contract. */
import type { LevelDefinition } from './levels.ts'
export type CompletionSummary = { level: number; baseScore: number; lives: number; elapsed: number; maxCombo: number; livesBonus: number; timeBonus: number; noMissBonus: number; totalScore: number; stars: number }
export function completionSummary(level: LevelDefinition, baseScore: number, lives: number, elapsed: number, maxCombo = 1, misses = 0): CompletionSummary {
  const livesBonus = Math.max(0, lives) * 500
  const timeBonus = Math.max(0, Math.floor(level.parSeconds - elapsed)) * 25
  const noMissBonus = misses === 0 ? 1000 : 0
  const totalScore = Math.min(Number.MAX_SAFE_INTEGER, baseScore + livesBonus + timeBonus + noMissBonus)
  const stars = totalScore >= level.threshold2 || misses === 0 ? 3 : totalScore >= level.threshold1 ? 2 : 1
  return { level: level.id, baseScore, lives, elapsed, maxCombo, livesBonus, timeBonus, noMissBonus, totalScore, stars }
}

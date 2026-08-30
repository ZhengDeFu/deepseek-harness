/* oxlint-disable @stylistic/max-len -- compact scoring assertions. */
import { describe, expect, it } from 'vitest'
import { completionSummary } from '../src/client/completion.ts'
import { LEVELS } from '../src/client/levels.ts'
describe('completion scoring', () => {
  it('adds lives, time and no-miss bonuses and awards inclusive stars', () => { const level = LEVELS[0]!; const result = completionSummary(level, 1000, 3, level.parSeconds - 10, 4, 0); expect(result.livesBonus).toBe(1500); expect(result.timeBonus).toBe(250); expect(result.noMissBonus).toBe(1000); expect(result.totalScore).toBe(3750); expect(result.stars).toBe(3) })
  it('awards one or two stars without a no-miss clear', () => { const level = LEVELS[0]!; expect(completionSummary(level, 0, 0, level.parSeconds, 1, 1).stars).toBe(1); expect(completionSummary(level, level.threshold1, 0, level.parSeconds, 1, 1).stars).toBe(2) })
})

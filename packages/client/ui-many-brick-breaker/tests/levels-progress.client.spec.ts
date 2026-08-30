/* oxlint-disable @stylistic/max-len, typescript/no-dynamic-delete -- compact in-memory storage fixture. */
import { describe, expect, it } from 'vitest'
import { LEVELS, validateLevels } from '../src/client/levels.ts'
import { completeLevel, freshProgress, loadProgress, PROGRESS_KEY, resetProgress, saveProgress } from '../src/client/progress.ts'

function memoryStorage(seed: Record<string, string> = {}) { return { getItem: (key: string) => seed[key] ?? null, setItem: (key: string, value: string) => { seed[key] = value }, removeItem: (key: string) => { delete seed[key] }, seed } }

describe('ManyBrickBreaker levels and progression', () => {
  it('ships ten deterministic validated release layouts', () => {
    expect(LEVELS).toHaveLength(10); expect(LEVELS.map(level => level.id)).toEqual([1,2,3,4,5,6,7,8,9,10]); expect(LEVELS.map(level => level.name)).toEqual(['Rectangle','Pyramid','Diamond','Heart','Smile','Tunnel','Islands','Checker','Spiral','Finale']); expect(() =>{  validateLevels(LEVELS) }).not.toThrow(); expect(LEVELS[0]?.rows.join('')).not.toContain('M'); expect(LEVELS[2]?.rows.join('')).not.toContain('H')
  })
  it('rejects malformed tokens, dimensions, duplicates and unwinnable levels', () => {
    const base = LEVELS[0]!; expect(() =>{  validateLevels([{ ...base, rows: ['?'.repeat(12), ...base.rows.slice(1)] }]) }).toThrow(/Invalid token/); expect(() =>{  validateLevels([{ ...base, rows: ['1', ...base.rows.slice(1)] }]) }).toThrow(/row width/); expect(() =>{  validateLevels([base, base]) }).toThrow(/Invalid level/); expect(() =>{  validateLevels([{ ...base, rows: Array(8).fill('X'.repeat(12)) }]) }).toThrow(/unwinnable/)
  })
  it('stores monotonic stars, high scores, best time and unlocks', () => {
    let progress = freshProgress(); progress = completeLevel(progress, 1, 1500, 90, 1400, 2400, false); expect(progress.unlockedLevel).toBe(2); expect(progress.levels['1']).toEqual({ stars: 2, highScore: 1500, bestTime: 90 }); progress = completeLevel(progress, 1, 900, 100, 1400, 2400, false); expect(progress.levels['1']).toEqual({ stars: 2, highScore: 1500, bestTime: 90 }); progress = completeLevel(progress, 1, 800, 80, 1400, 2400, true); expect(progress.levels['1']).toEqual({ stars: 3, highScore: 1500, bestTime: 80 })
  })
  it('persists deterministically and safely resets corrupt state', () => {
    const storage = memoryStorage(); const progress = completeLevel(freshProgress(), 1, 100, 12, 200, 300, false); saveProgress(storage, progress); expect(loadProgress(storage)).toEqual(progress); storage.seed[PROGRESS_KEY] = '{broken'; expect(loadProgress(storage)).toEqual(freshProgress()); saveProgress(storage, progress); expect(resetProgress(storage)).toEqual(freshProgress()); expect(storage.seed[PROGRESS_KEY]).toBeUndefined()
  })
})

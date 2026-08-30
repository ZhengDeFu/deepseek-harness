/* oxlint-disable @stylistic/max-len, typescript/no-non-null-assertion -- compact storage codec. */
export const PROGRESS_KEY = 'dsh.many-brick-breaker.progress.v1'
export type LevelResult = { stars: number; highScore: number; bestTime: number | null }
export type Progress = { version: 1; unlockedLevel: number; levels: Record<string, LevelResult> }
export const freshProgress = (): Progress => ({ version: 1, unlockedLevel: 1, levels: {} })
export function loadProgress(storage: Pick<Storage, 'getItem'>): Progress {
  try { const value = JSON.parse(storage.getItem(PROGRESS_KEY) ?? '') as Partial<Progress>; if (value.version === 1 && Number.isInteger(value.unlockedLevel) && value.unlockedLevel! >= 1 && value.levels && typeof value.levels === 'object') return { version: 1, unlockedLevel: Math.min(10, value.unlockedLevel!), levels: value.levels } } catch { /* corrupt state safely falls back */ }
  return freshProgress()
}
export function completeLevel(progress: Progress, level: number, score: number, elapsed: number, threshold1: number, threshold2: number, noMiss: boolean): Progress {
  const stars = score >= threshold2 || noMiss ? 3 : score >= threshold1 ? 2 : 1, previous = progress.levels[String(level)]
  return { version: 1, unlockedLevel: Math.max(progress.unlockedLevel, Math.min(10, level + 1)), levels: { ...progress.levels, [String(level)]: { stars: Math.max(stars, previous?.stars ?? 0), highScore: Math.max(score, previous?.highScore ?? 0), bestTime: previous?.bestTime == null ? elapsed : Math.min(elapsed, previous.bestTime) } } }
}
export function saveProgress(storage: Pick<Storage, 'setItem'>, progress: Progress): void { storage.setItem(PROGRESS_KEY, JSON.stringify(progress)) }
export function resetProgress(storage: Pick<Storage, 'removeItem'>): Progress { storage.removeItem(PROGRESS_KEY); return freshProgress() }

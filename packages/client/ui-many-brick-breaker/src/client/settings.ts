/* oxlint-disable @stylistic/max-len -- compact persisted settings contract. */
export type ControlScheme = 'arrows' | 'ad' | 'both'
export type Difficulty = 'easy' | 'normal' | 'hard'
export type Settings = { control: ControlScheme; pointer: boolean; selectedDifficulty: Difficulty; musicVolume: number; sfxVolume: number; mute: boolean; reducedMotion: boolean; highContrast: boolean; pauseWhenHidden: boolean }
export type DifficultyProfile = { lives: number; paddleWidth: number; ballSpeed: number; dropChance: number }
export const SETTINGS_KEY = 'dsh.many-brick-breaker.settings.v1'
export const defaultSettings = (): Settings => ({ control: 'both', pointer: true, selectedDifficulty: 'normal', musicVolume: 20, sfxVolume: 30, mute: false, reducedMotion: false, highContrast: false, pauseWhenHidden: true })
export const difficultyProfile = (value: Difficulty): DifficultyProfile => value === 'easy' ? { lives: 5, paddleWidth: 210, ballSpeed: .85, dropChance: .30 } : value === 'hard' ? { lives: 3, paddleWidth: 140, ballSpeed: 1.2, dropChance: .18 } : { lives: 3, paddleWidth: 170, ballSpeed: 1, dropChance: .25 }
export function loadSettings(storage: Pick<Storage, 'getItem'>): Settings { try { const parsed = JSON.parse(storage.getItem(SETTINGS_KEY) ?? '') as Partial<Settings>; const defaults=defaultSettings(); if (!['arrows','ad','both'].includes(parsed.control ?? '') || !['easy','normal','hard'].includes(parsed.selectedDifficulty ?? '')) return defaults; return { ...defaults, ...parsed, musicVolume: Math.max(0,Math.min(100,Number(parsed.musicVolume))), sfxVolume: Math.max(0,Math.min(100,Number(parsed.sfxVolume))) } } catch { return defaultSettings() } }
export function saveSettings(storage: Pick<Storage, 'setItem'>, value: Settings): void { storage.setItem(SETTINGS_KEY, JSON.stringify(value)) }

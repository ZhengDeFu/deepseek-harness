import { describe, expect, it } from 'vitest'
import { defaultSettings } from '../src/client/settings.ts'
import { acceptsMoveKey, runtimePreferences } from '../src/client/runtime-preferences.ts'
describe('runtime preferences', () => {
  it('maps difficulty to speed and drop boundaries', () => { expect(runtimePreferences({ ...defaultSettings(),selectedDifficulty:'easy' })).toMatchObject({ velocityScale:.85,dropChance:.30 }); expect(runtimePreferences({ ...defaultSettings(),selectedDifficulty:'hard' })).toMatchObject({ velocityScale:1.2,dropChance:.18 }) })
  it('gates keyboard schemes and pointer input', () => { const arrows=runtimePreferences({ ...defaultSettings(),control:'arrows',pointer:false }); expect(acceptsMoveKey('ArrowLeft',arrows)).toBe(true); expect(acceptsMoveKey('a',arrows)).toBe(false); expect(arrows.pointer).toBe(false); const ad=runtimePreferences({ ...defaultSettings(),control:'ad' }); expect(acceptsMoveKey('ArrowRight',ad)).toBe(false); expect(acceptsMoveKey('D',ad)).toBe(true) })
  it('carries accessibility and visibility preferences', () => { expect(runtimePreferences({ ...defaultSettings(),reducedMotion:true,highContrast:true,pauseWhenHidden:false })).toMatchObject({ reducedMotion:true,highContrast:true,pauseWhenHidden:false }) })
})

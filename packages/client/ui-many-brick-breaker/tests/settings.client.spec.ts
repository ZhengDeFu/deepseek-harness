/* oxlint-disable @stylistic/max-len -- compact persistence fixtures. */
import { describe, expect, it } from 'vitest'
import { defaultSettings, difficultyProfile, loadSettings, saveSettings, SETTINGS_KEY } from '../src/client/settings.ts'
const storage = () => { const values: Record<string,string>={}; return { values, getItem:(key:string)=>values[key]??null, setItem:(key:string,value:string)=>{ values[key]=value } } }
describe('browser settings', () => {
  it('round trips settings and falls back from malformed storage', () => { const s=storage(); const value={ ...defaultSettings(), mute:true, highContrast:true, selectedDifficulty:'hard' as const }; saveSettings(s,value); expect(loadSettings(s)).toEqual(value); s.values[SETTINGS_KEY]='{bad'; expect(loadSettings(s)).toEqual(defaultSettings()) })
  it('clamps volumes and rejects invalid enums', () => { const s=storage(); s.values[SETTINGS_KEY]=JSON.stringify({ ...defaultSettings(),musicVolume:900,sfxVolume:-5 }); expect(loadSettings(s)).toMatchObject({ musicVolume:100,sfxVolume:0 }); s.values[SETTINGS_KEY]=JSON.stringify({ ...defaultSettings(),control:'bad' }); expect(loadSettings(s)).toEqual(defaultSettings()) })
  it('exposes immutable difficulty boundaries', () => { expect(difficultyProfile('easy')).toEqual({ lives:5,paddleWidth:210,ballSpeed:.85,dropChance:.30 }); expect(difficultyProfile('normal').paddleWidth).toBe(170); expect(difficultyProfile('hard')).toEqual({ lives:3,paddleWidth:140,ballSpeed:1.2,dropChance:.18 }) })
})

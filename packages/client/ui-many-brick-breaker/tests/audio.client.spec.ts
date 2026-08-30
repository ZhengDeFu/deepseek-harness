import { describe, expect, it, vi } from 'vitest'
import { GameAudio, soundGain } from '../src/client/audio.ts'
import { defaultSettings } from '../src/client/settings.ts'
describe('browser audio service', () => {
  it('maps volume, mute and clamps malformed values', () => { expect(soundGain(defaultSettings())).toBe(.3); expect(soundGain({ ...defaultSettings(),mute:true })).toBe(0); expect(soundGain({ ...defaultSettings(),sfxVolume:500 })).toBe(1) })
  it('unlocks after gesture, plays deterministic cues and disposes', async () => { const port={ resume:vi.fn(async()=>{}),tone:vi.fn(),close:vi.fn() }; const audio=new GameAudio(port,defaultSettings()); await audio.unlock(); audio.play('brick'); expect(port.resume).toHaveBeenCalledOnce(); expect(port.tone).toHaveBeenCalledWith(620,.035,.3); audio.update({ ...defaultSettings(),mute:true }); audio.play('win'); expect(port.tone).toHaveBeenCalledOnce(); audio.dispose(); expect(port.close).toHaveBeenCalledOnce() })
})

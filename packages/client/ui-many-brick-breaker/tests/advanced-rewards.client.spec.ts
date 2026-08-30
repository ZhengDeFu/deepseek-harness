import { describe, expect, it } from 'vitest'
import { activeRewards, applyReward, consumeShield, fireLaser, freshRewards, isCatch, isFireball, isPiercing } from '../src/client/advanced-rewards.ts'
describe('advanced browser rewards', () => {
  it('stacks timed effects from their later boundary', () => { const s=freshRewards(); applyReward(s,'piercing',10); applyReward(s,'piercing',12); expect(s.piercingUntil).toBe(40); applyReward(s,'catch',10); applyReward(s,'fireball',10); expect(activeRewards(s,20)).toEqual(['Piercing 20s','Catch 2s']) })
  it('consumes shield once and caps laser ammo', () => { const s=freshRewards(); applyReward(s,'shield',0); expect(consumeShield(s)).toBe(true); expect(consumeShield(s)).toBe(false); for(let i=0;i<5;i++) applyReward(s,'laser',0); expect(s.laserAmmo).toBe(9); expect(fireLaser(s)).toBe(true); expect(s.laserAmmo).toBe(8) })
  it('exposes collision and catch boundaries', () => { const s=freshRewards(); applyReward(s,'piercing',5); applyReward(s,'fireball',5); applyReward(s,'catch',5); expect(isPiercing(s,19.9)).toBe(true); expect(isFireball(s,15)).toBe(false); expect(isCatch(s,16.9)).toBe(true) })
  it('awards a saturating score bonus', () => { const s=freshRewards(); applyReward(s,'score',0); expect(s.score).toBe(1000); s.score=Number.MAX_SAFE_INTEGER-5; applyReward(s,'score',0); expect(s.score).toBe(Number.MAX_SAFE_INTEGER) })
})

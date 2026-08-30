/* oxlint-disable @stylistic/max-len -- compact mutable reward state. */
export type AdvancedReward = 'shield' | 'piercing' | 'laser' | 'catch' | 'fireball' | 'score'
export type RewardState = { shield: boolean; piercingUntil: number; laserAmmo: number; catchUntil: number; fireballUntil: number; score: number }
export const freshRewards = (): RewardState => ({ shield: false, piercingUntil: 0, laserAmmo: 0, catchUntil: 0, fireballUntil: 0, score: 0 })
export function applyReward(state: RewardState, type: AdvancedReward, now: number): void { if (!Number.isFinite(now)) return; if (type === 'shield') state.shield = true; else if (type === 'piercing') state.piercingUntil = Math.max(state.piercingUntil, now) + 15; else if (type === 'laser') state.laserAmmo = Math.min(9, state.laserAmmo + 3); else if (type === 'catch') state.catchUntil = Math.max(state.catchUntil, now) + 12; else if (type === 'fireball') state.fireballUntil = Math.max(state.fireballUntil, now) + 10; else state.score = Math.min(Number.MAX_SAFE_INTEGER, state.score + 1000) }
export function consumeShield(state: RewardState): boolean { if (!state.shield) return false; state.shield = false; return true }
export function fireLaser(state: RewardState): boolean { if (state.laserAmmo <= 0) return false; state.laserAmmo--; return true }
export function isPiercing(state: RewardState, now: number): boolean { return state.piercingUntil > now }
export function isFireball(state: RewardState, now: number): boolean { return state.fireballUntil > now }
export function isCatch(state: RewardState, now: number): boolean { return state.catchUntil > now }
export function activeRewards(state: RewardState, now: number): string[] { const active: string[]=[]; if (state.shield) active.push('Shield'); if (state.piercingUntil > now) active.push('Piercing ' + Math.ceil(state.piercingUntil-now) + 's'); if (state.laserAmmo) active.push('Laser ×' + state.laserAmmo); if (state.catchUntil > now) active.push('Catch ' + Math.ceil(state.catchUntil-now) + 's'); if (state.fireballUntil > now) active.push('Fire Ball ' + Math.ceil(state.fireballUntil-now) + 's'); return active }

/* oxlint-disable @stylistic/max-len -- compact mutable simulation records. */
export type BrickKind = 'normal' | 'metal' | 'explosive' | 'moving' | 'hidden'
export type WebBrick = { id: number; row: number; col: number; kind: BrickKind; hp: number; maxHp: number; alive: boolean; revealed: boolean; x: number; y: number; baseX: number; direction: 1 | -1; score: number }
export type BrickHit = { destroyed: number[]; damaged: number[]; score: number; dropIds: number[]; metal: boolean }
export function brickFromToken(token: string, row: number, col: number): WebBrick | null {
  if (token === '.') return null
  const kind: BrickKind = token === 'X' ? 'metal' : token === 'E' ? 'explosive' : token === 'M' ? 'moving' : token === 'H' ? 'hidden' : 'normal'
  const hp = token === '3' ? 3 : token === '2' ? 2 : 1, score = hp === 3 ? 450 : hp === 2 ? 250 : kind === 'explosive' ? 400 : kind === 'moving' ? 350 : kind === 'hidden' ? 450 : 100
  return { id: row * 12 + col + 1, row, col, kind, hp: kind === 'metal' ? 1 : hp, maxHp: hp, alive: true, revealed: kind !== 'hidden', x: 64 + col * 70, y: 70 + row * 32, baseX: 64 + col * 70, direction: 1, score }
}
export function hitBrick(bricks: WebBrick[], id: number): BrickHit {
  const root = bricks.find(brick => brick.id === id)
  if (!root?.alive) return { destroyed: [], damaged: [], score: 0, dropIds: [], metal: false }
  if (root.kind === 'metal') return { destroyed: [], damaged: [], score: 0, dropIds: [], metal: true }
  const queue = [root], seen = new Set<number>(), destroyed: number[] = [], damaged: number[] = [], dropIds: number[] = []; let score = 0
  while (queue.length) { const brick = queue.shift(); if (!brick || seen.has(brick.id) || !brick.alive || brick.kind === 'metal') continue; seen.add(brick.id); brick.revealed = true; brick.hp--; damaged.push(brick.id); if (brick.hp > 0) continue; brick.alive = false; destroyed.push(brick.id); dropIds.push(brick.id); score += brick.score; if (brick.kind === 'explosive') for (const neighbor of bricks) if (neighbor.alive && Math.abs(neighbor.row - brick.row) <= 1 && Math.abs(neighbor.col - brick.col) <= 1) queue.push(neighbor) }
  return { destroyed, damaged, score, dropIds, metal: false }
}
export function moveBricks(bricks: WebBrick[], dt: number): void { if (!Number.isFinite(dt) || dt <= 0) return; for (const brick of bricks) if (brick.alive && brick.kind === 'moving') { brick.x += brick.direction * 42 * dt; if (brick.x > brick.baseX + 28) { brick.x = brick.baseX + 28; brick.direction = -1 } else if (brick.x < brick.baseX - 28) { brick.x = brick.baseX - 28; brick.direction = 1 } } }
export function levelComplete(bricks: readonly WebBrick[]): boolean { return bricks.every(brick => !brick.alive || brick.kind === 'metal') }

/* oxlint-disable @stylistic/max-len -- compact deterministic brick assertions. */
import { describe, expect, it } from 'vitest'
import { brickFromToken, hitBrick, levelComplete, moveBricks } from '../src/client/bricks.ts'
describe('browser brick behaviors', () => {
  it('applies durable stages and scores only once on destruction', () => { const brick = brickFromToken('3',0,0)!; expect(hitBrick([brick],brick.id).score).toBe(0); expect(brick.hp).toBe(2); hitBrick([brick],brick.id); const last=hitBrick([brick],brick.id); expect(last.score).toBe(450); expect(last.dropIds).toEqual([brick.id]); expect(hitBrick([brick],brick.id).score).toBe(0) })
  it('keeps metal indestructible and excluded from completion', () => { const metal=brickFromToken('X',0,0)!, normal=brickFromToken('1',0,1)!; expect(hitBrick([metal,normal],metal.id).metal).toBe(true); hitBrick([metal,normal],normal.id); expect(levelComplete([metal,normal])).toBe(true) })
  it('resolves explosive chains deterministically without duplicate rewards', () => { const a=brickFromToken('E',0,0)!, b=brickFromToken('E',0,1)!, c=brickFromToken('1',1,1)!; const result=hitBrick([a,b,c],a.id); expect(result.destroyed).toEqual([a.id,b.id,c.id]); expect(new Set(result.dropIds).size).toBe(3); expect(result.score).toBe(900) })
  it('reveals hidden bricks and moves moving bricks in bounded ping-pong', () => { const hidden=brickFromToken('H',0,0)!, moving=brickFromToken('M',0,1)!; expect(hidden.revealed).toBe(false); hitBrick([hidden],hidden.id); expect(hidden.revealed).toBe(true); const base=moving.x; moveBricks([moving],1); expect(moving.x).toBe(base+28); moveBricks([moving],2); expect(moving.x).toBe(base-28) })
})

/* oxlint-disable @stylistic/max-len -- compact canvas game operations are intentionally kept together. */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { SidebarFooterActionOwnerProps } from '@deepseek-ai/dsh-client-ui-sidebar/client'
import css from './ManyBrickBreaker.module.css'
import { GameShell } from './GameShell.tsx'
import { LEVELS } from './levels.ts'
import { completionSummary, type CompletionSummary } from './completion.ts'
import { brickFromToken, hitBrick, levelComplete, moveBricks, type WebBrick } from './bricks.ts'
import { beginSubstep, freshCombo, paddleReset, scoreBrick, type ComboState } from './combo.ts'
import { difficultyProfile, type Settings } from './settings.ts'
import { acceptsMoveKey, runtimePreferences } from './runtime-preferences.ts'
import { browserAudioPort, GameAudio } from './audio.ts'
import { activeRewards, applyReward, consumeShield, fireLaser, freshRewards, isCatch, isFireball, isPiercing, type AdvancedReward, type RewardState } from './advanced-rewards.ts'

type Brick = WebBrick
type PowerUpType = 'expand' | 'slow' | 'life' | 'multiball' | AdvancedReward
type PowerUp = { type: PowerUpType; x: number; y: number }
type ExtraBall = { x: number; y: number; vx: number; vy: number }
type LaserShot = { x: number; y: number }
type Game = { laserShots: LaserShot[]; dropChance: number; paddleX: number; paddleWidth: number; ballX: number; ballY: number; vx: number; vy: number; running: boolean; paused: boolean; score: number; lives: number; won: boolean; over: boolean; bricks: Brick[]; powerUps: PowerUp[]; extraBalls: ExtraBall[]; expandTime: number; combo: ComboState; rewards: RewardState; elapsed: number }
const W = 960, H = 600, BASE_PW = 170, EXPANDED_PW = 245, PH = 18, BY = 550, R = 8
const PADDLE_SPEED = 430, POWER_UP_SPEED = 120, EFFECT_SECONDS = 15
const POWER_UP_STYLE: Record<PowerUpType, { label: string; color: string }> = { expand: { label: 'E', color: '#38bdf8' }, slow: { label: 'S', color: '#a78bfa' }, life: { label: '♥', color: '#fb7185' }, multiball: { label: '×3', color: '#fbbf24' }, shield: { label: 'SH', color: '#60a5fa' }, piercing: { label: 'P', color: '#c084fc' }, laser: { label: 'L', color: '#f43f5e' }, catch: { label: 'C', color: '#34d399' }, fireball: { label: 'F', color: '#fb923c' }, score: { label: '+', color: '#fde047' } }

function fresh(levelId = 1, settings?: Settings): Game {
  const effective = settings ?? { ...({} as Settings), selectedDifficulty: 'normal' }, profile = difficultyProfile(effective.selectedDifficulty), prefs = runtimePreferences(effective), bricks: Brick[] = [], level = LEVELS[levelId - 1] ?? LEVELS[0]
  for (let row = 0; row < 8; row++) for (let col = 0; col < 12; col++) {
    const token = level?.rows[row]?.[col] ?? '.', brick = brickFromToken(token, row, col)
    if (brick) bricks.push(brick)
  }
  return { laserShots: [], dropChance: prefs.dropChance, paddleX: (W - profile.paddleWidth) / 2, paddleWidth: profile.paddleWidth, ballX: W / 2, ballY: BY - R, vx: 220 * prefs.velocityScale, vy: -290 * prefs.velocityScale, running: false, paused: false, score: 0, lives: profile.lives, won: false, over: false, bricks, powerUps: [], extraBalls: [], expandTime: 0, combo: freshCombo(), rewards: freshRewards(), elapsed: 0 }
}

function resetBall(g: Game) { g.running = false; g.ballX = g.paddleX + g.paddleWidth / 2; g.ballY = BY - R; g.vx = 220; g.vy = -290 }

function spawnPowerUp(g: Game, brick: Brick) {
  if (brick.kind === 'metal' || Math.random() >= g.dropChance) return
  const roll = Math.floor(Math.random() * 100)
  const rewards: PowerUpType[] = ['expand','slow','life','multiball','shield','piercing','laser','catch','fireball','score']
  const type = rewards[Math.min(rewards.length - 1, Math.floor(roll / 10))] ?? 'expand'
  g.powerUps.push({ type, x: brick.x + 29, y: brick.y + 11 })
}

function applyPowerUp(g: Game, type: PowerUpType) {
  if (type === 'expand') { g.paddleWidth = EXPANDED_PW; g.expandTime = EFFECT_SECONDS; g.paddleX = Math.min(g.paddleX, W - g.paddleWidth) }
  else if (type === 'slow') { const speed = Math.hypot(g.vx, g.vy); if (speed > 300) { const scale = Math.max(300, speed * .8) / speed; g.vx *= scale; g.vy *= scale } }
  else if (type === 'life') g.lives = Math.min(5, g.lives + 1)
  else if (type === 'multiball' && g.running) {
    const speed = Math.max(340, Math.hypot(g.vx, g.vy))
    g.extraBalls.push({ x: g.ballX, y: g.ballY, vx: -speed * .72, vy: -speed * .7 }, { x: g.ballX, y: g.ballY, vx: speed * .72, vy: -speed * .7 })
  } else if (type !== 'multiball') { applyReward(g.rewards, type, g.elapsed); if (type === 'score') { g.combo.score = Math.min(Number.MAX_SAFE_INTEGER, g.combo.score + 1000); g.score = g.combo.score } }
}

function stepExtraBall(g: Game, ball: ExtraBall, dt: number): boolean {
  ball.x += ball.vx * dt; ball.y += ball.vy * dt
  if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx) }
  if (ball.x > W - R) { ball.x = W - R; ball.vx = -Math.abs(ball.vx) }
  if (ball.y < R) { ball.y = R; ball.vy = Math.abs(ball.vy) }
  if (ball.y > H + R) return false
  if (ball.vy > 0 && ball.y + R >= BY && ball.y - R <= BY + PH && ball.x >= g.paddleX && ball.x <= g.paddleX + g.paddleWidth) {
    ball.y = BY - R; const offset = Math.max(-1, Math.min(1, (ball.x - (g.paddleX + g.paddleWidth / 2)) / (g.paddleWidth / 2))); const speed = Math.max(340, Math.hypot(ball.vx, ball.vy)); const angle = offset * Math.PI * .36; ball.vx = speed * Math.sin(angle); ball.vy = -speed * Math.cos(angle)
  }
  for (const b of g.bricks) {
    if (!b.alive || ball.x + R < b.x || ball.x - R > b.x + 58 || ball.y + R < b.y || ball.y - R > b.y + 22) continue
    const left = ball.x + R - b.x, right = b.x + 58 - (ball.x - R), top = ball.y + R - b.y, bottom = b.y + 22 - (ball.y - R)
    if (Math.min(left, right) < Math.min(top, bottom)) { if (left < right) { ball.x = b.x - R; ball.vx = -Math.abs(ball.vx) } else { ball.x = b.x + 58 + R; ball.vx = Math.abs(ball.vx) } }
    else if (top < bottom) { ball.y = b.y - R; ball.vy = -Math.abs(ball.vy) } else { ball.y = b.y + 22 + R; ball.vy = Math.abs(ball.vy) }
    const powered = isPiercing(g.rewards, g.elapsed) || isFireball(g.rewards, g.elapsed); let result = hitBrick(g.bricks, b.id); while (powered && b.alive && b.kind !== 'metal') { const next = hitBrick(g.bricks, b.id); result = { ...result, destroyed: [...result.destroyed, ...next.destroyed], dropIds: [...result.dropIds, ...next.dropIds], score: result.score + next.score } } for (const destroyedId of result.destroyed) { const destroyed = g.bricks.find(item => item.id === destroyedId); if (destroyed) scoreBrick(g.combo, destroyedId, destroyed.score) } g.score = g.combo.score; for (const dropId of result.dropIds) { const destroyed = g.bricks.find(item => item.id === dropId); if (destroyed) spawnPowerUp(g, destroyed) }
    break
  }
  return true
}

function step(g: Game, dt: number) {
  if (g.paused || g.won || g.over) return
  g.elapsed += dt
  moveBricks(g.bricks, dt)
  beginSubstep(g.combo)
  if (g.expandTime > 0) { g.expandTime -= dt; if (g.expandTime <= 0) { g.paddleWidth = BASE_PW; g.paddleX = Math.min(g.paddleX, W - BASE_PW) } }
  for (const item of g.powerUps) item.y += POWER_UP_SPEED * dt
  g.powerUps = g.powerUps.filter((item) => {
    if (item.y + 12 >= BY && item.y - 12 <= BY + PH && item.x + 16 >= g.paddleX && item.x - 16 <= g.paddleX + g.paddleWidth) { applyPowerUp(g, item.type); return false }
    return item.y < H + 20
  })
  if (!g.running) { g.ballX = g.paddleX + g.paddleWidth / 2; g.ballY = BY - R; return }
  g.laserShots = g.laserShots.filter((shot) => { shot.y -= 650 * dt; for (const brick of g.bricks) if (brick.alive && shot.x >= brick.x && shot.x <= brick.x + 58 && shot.y >= brick.y && shot.y <= brick.y + 22) { const result = hitBrick(g.bricks, brick.id); for (const id of result.destroyed) { const destroyed = g.bricks.find(item => item.id === id); if (destroyed) scoreBrick(g.combo, id, destroyed.score) }; g.score = g.combo.score; return false } return shot.y > 0 })
  g.extraBalls = g.extraBalls.filter(ball => stepExtraBall(g, ball, dt))
  g.ballX += g.vx * dt; g.ballY += g.vy * dt
  if (g.ballX < R) { g.ballX = R; g.vx = Math.abs(g.vx) }
  if (g.ballX > W - R) { g.ballX = W - R; g.vx = -Math.abs(g.vx) }
  if (g.ballY < R) { g.ballY = R; g.vy = Math.abs(g.vy) }
  if (g.ballY > H + R) { if (consumeShield(g.rewards)) { resetBall(g); return } g.lives--; if (g.lives <= 0) { g.over = true; g.running = false } else resetBall(g); return }
  if (g.vy > 0 && g.ballY + R >= BY && g.ballY - R <= BY + PH && g.ballX >= g.paddleX && g.ballX <= g.paddleX + g.paddleWidth) {
    g.ballY = BY - R
    if (isCatch(g.rewards, g.elapsed)) { g.running = false; return }
    const offset = Math.max(-1, Math.min(1, (g.ballX - (g.paddleX + g.paddleWidth / 2)) / (g.paddleWidth / 2)))
    const speed = Math.max(340, Math.hypot(g.vx, g.vy))
    paddleReset(g.combo)
    const angle = offset * Math.PI * .36
    g.vx = speed * Math.sin(angle); g.vy = -speed * Math.cos(angle)
  }
  for (const b of g.bricks) {
    if (!b.alive || g.ballX + R < b.x || g.ballX - R > b.x + 58 || g.ballY + R < b.y || g.ballY - R > b.y + 22) continue
    const overlapLeft = g.ballX + R - b.x, overlapRight = b.x + 58 - (g.ballX - R)
    const overlapTop = g.ballY + R - b.y, overlapBottom = b.y + 22 - (g.ballY - R)
    const horizontal = Math.min(overlapLeft, overlapRight), vertical = Math.min(overlapTop, overlapBottom)
    if (horizontal < vertical) {
      if (overlapLeft < overlapRight) { g.ballX = b.x - R; g.vx = -Math.abs(g.vx) }
      else { g.ballX = b.x + 58 + R; g.vx = Math.abs(g.vx) }
    } else if (overlapTop < overlapBottom) { g.ballY = b.y - R; g.vy = -Math.abs(g.vy) }
    else { g.ballY = b.y + 22 + R; g.vy = Math.abs(g.vy) }
    const powered = isPiercing(g.rewards, g.elapsed) || isFireball(g.rewards, g.elapsed); let result = hitBrick(g.bricks, b.id); while (powered && b.alive && b.kind !== 'metal') { const next = hitBrick(g.bricks, b.id); result = { ...result, destroyed: [...result.destroyed, ...next.destroyed], dropIds: [...result.dropIds, ...next.dropIds], score: result.score + next.score } } for (const destroyedId of result.destroyed) { const destroyed = g.bricks.find(item => item.id === destroyedId); if (destroyed) scoreBrick(g.combo, destroyedId, destroyed.score) } g.score = g.combo.score; for (const dropId of result.dropIds) { const destroyed = g.bricks.find(item => item.id === dropId); if (destroyed) spawnPowerUp(g, destroyed) }
    break
  }
  if (levelComplete(g.bricks)) { g.won = true; g.running = false }
}

function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  c.beginPath(); c.roundRect(x, y, w, h, radius)
}

function paint(c: CanvasRenderingContext2D, g: Game, highContrast = false, reducedMotion = false) {
  const grad = c.createRadialGradient(W / 2, H * .35, 20, W / 2, H * .45, 650)
  grad.addColorStop(0, '#18295a'); grad.addColorStop(.48, '#0a1733'); grad.addColorStop(1, '#040914')
  c.fillStyle = grad; c.fillRect(0, 0, W, H)

  c.save()
  for (let i = 0; i < (reducedMotion ? 0 : 70); i++) {
    const x = (i * 137.5) % W, y = 55 + ((i * 83) % 480), pulse = .25 + .35 * Math.sin(i + performance.now() / 1100)
    c.fillStyle = `rgba(150,190,255,${pulse})`; c.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1)
  }
  c.restore()

  c.fillStyle = 'rgba(8,15,32,.72)'; rounded(c, 20, 16, 174, 48, 14); c.fill()
  rounded(c, W - 194, 16, 174, 48, 14); c.fill()
  c.fillStyle = '#8ea1c7'; c.font = '600 11px system-ui'; c.letterSpacing = '2px'; c.fillText('SCORE', 38, 36); c.fillText('LIVES', W - 176, 36)
  c.fillStyle = '#f8fafc'; c.font = '800 22px system-ui'; c.fillText(String(g.score).padStart(4, '0'), 38, 57); const effects = activeRewards(g.rewards, g.elapsed); if (effects.length) { c.fillStyle = '#e0f2fe'; c.font = '700 12px system-ui'; c.fillText(effects.join(' · '), 210, 28) }; if (g.combo.combo > 1) { c.fillStyle = '#fbbf24'; c.font = '800 18px system-ui'; c.fillText('COMBO ×' + g.combo.combo, W / 2 - 55, 48) }
  c.fillStyle = '#ff6b91'; c.font = '20px system-ui'; c.fillText('♥'.repeat(g.lives) + '♡'.repeat(3 - g.lives), W - 176, 57)

  for (const b of g.bricks) if (b.alive) {
    c.save(); c.shadowBlur = b.kind === 'metal' ? 5 : 12; c.shadowColor = b.kind === 'metal' ? '#93a4c3' : b.kind === 'explosive' ? '#f97316' : b.kind === 'moving' ? '#22d3ee' : '#a78bfa'
    const brickGrad = c.createLinearGradient(b.x, b.y, b.x, b.y + 22)
    brickGrad.addColorStop(0, b.kind === 'metal' ? '#a5b4cc' : b.kind === 'explosive' ? '#fb923c' : b.kind === 'moving' ? '#67e8f9' : b.kind === 'hidden' && !b.revealed ? '#1e293b' : b.hp === 3 ? '#ef4444' : b.hp === 2 ? '#f59e0b' : '#32c57a'); brickGrad.addColorStop(1, b.kind === 'metal' ? '#52627d' : '#164e63')
    c.fillStyle = brickGrad; rounded(c, b.x, b.y, 58, 22, 6); c.fill()
    c.strokeStyle = highContrast ? '#fff' : 'rgba(255,255,255,.28)'; c.lineWidth = 1; rounded(c, b.x + .5, b.y + .5, 57, 21, 5.5); c.stroke()
    c.fillStyle = '#fff'; c.font = '800 12px system-ui'; c.textAlign = 'center'; c.fillText(b.kind === 'metal' ? '#' : b.kind === 'explosive' ? '!' : b.kind === 'moving' ? '↔' : b.kind === 'hidden' && !b.revealed ? '?' : String(b.hp), b.x + 29, b.y + 16); c.textAlign = 'start'; c.restore()
  }

  c.save(); c.shadowColor = '#55c7ff'; c.shadowBlur = 20
  for (const item of g.powerUps) { const style = POWER_UP_STYLE[item.type]; c.save(); c.shadowColor = style.color; c.shadowBlur = 16; c.fillStyle = style.color; rounded(c, item.x - 16, item.y - 11, 32, 22, 8); c.fill(); c.fillStyle = '#fff'; c.font = '800 14px system-ui'; c.textAlign = 'center'; c.fillText(style.label, item.x, item.y + 5); c.restore() }
  c.textAlign = 'start'
  const paddle = c.createLinearGradient(g.paddleX, BY, g.paddleX, BY + PH); paddle.addColorStop(0, '#9be7ff'); paddle.addColorStop(1, '#2788e8')
  c.fillStyle = paddle; rounded(c, g.paddleX, BY, g.paddleWidth, PH, 8); c.fill(); c.restore()
  c.save(); c.shadowColor = '#fff'; c.shadowBlur = 18; c.fillStyle = '#fff'; c.beginPath(); c.arc(g.ballX, g.ballY, R, 0, Math.PI * 2); for (const shot of g.laserShots) c.fillRect(shot.x - 2, shot.y - 12, 4, 14); for (const ball of g.extraBalls) { c.moveTo(ball.x + R, ball.y); c.arc(ball.x, ball.y, R, 0, Math.PI * 2) } c.fill(); c.restore()

  const message: readonly [string, string] | null = g.won ? ['LEVEL CLEARED!', 'Press R to play again'] : g.over ? ['GAME OVER', 'Press R to try again'] : g.paused ? ['PAUSED', 'Press P to continue'] : !g.running ? ['READY?', 'Space or click to launch'] : null
  if (message) {
    c.fillStyle = 'rgba(4,9,20,.78)'; rounded(c, W / 2 - 190, 350, 380, 88, 20); c.fill()
    c.strokeStyle = 'rgba(94,214,255,.28)'; rounded(c, W / 2 - 190, 350, 380, 88, 20); c.stroke()
    c.textAlign = 'center'; c.fillStyle = '#f8fafc'; c.font = '800 25px system-ui'; c.fillText(message[0], W / 2, 384)
    c.fillStyle = '#7dd3fc'; c.font = '500 15px system-ui'; c.fillText(message[1], W / 2, 414); c.textAlign = 'start'
  }
}

function GameCanvas({ level, onComplete, settings }: { level: number; onComplete: (summary: CompletionSummary) => void; settings: Settings }) {
  const prefs = runtimePreferences(settings), audio = useRef<GameAudio | null>(null), canvas = useRef<HTMLCanvasElement>(null), game = useRef(fresh(level, settings)), completed = useRef(false), started = useRef(performance.now()), pointer = useRef(false), keys = useRef({ left: false, right: false })
  const restart = useCallback(() => { game.current = fresh() }, [])
  useEffect(() => { try { audio.current = new GameAudio(browserAudioPort(), settings) } catch { audio.current = null } return () => { audio.current?.dispose(); audio.current = null } }, [settings])
  useEffect(() => {
    const el = canvas.current; if (!el) return
    const context = el.getContext('2d'); if (!context) return
    let frame = 0, last = performance.now()
    const loop = (now: number) => { const dt = Math.min(.025, (now - last) / 1000); last = now; const direction = Number(keys.current.right) - Number(keys.current.left); if (direction) game.current.paddleX = Math.max(0, Math.min(W - game.current.paddleWidth, game.current.paddleX + direction * PADDLE_SPEED * dt)); step(game.current, dt); paint(context, game.current, prefs.highContrast, prefs.reducedMotion); if (game.current.won && !completed.current) { completed.current = true; const definition = LEVELS[level - 1]; if (definition) onComplete(completionSummary(definition, game.current.score, game.current.lives, (now - started.current) / 1000, game.current.combo.maxCombo)) } frame = requestAnimationFrame(loop) }; frame = requestAnimationFrame(loop)
    const keyDown = (e: KeyboardEvent) => { const key = e.key.toLowerCase(); if (acceptsMoveKey(e.code === 'ArrowLeft' ? 'ArrowLeft' : key, prefs) && (e.code === 'ArrowLeft' || key === 'a')) { e.preventDefault(); keys.current.left = true } else if (acceptsMoveKey(e.code === 'ArrowRight' ? 'ArrowRight' : key, prefs) && (e.code === 'ArrowRight' || key === 'd')) { e.preventDefault(); keys.current.right = true } else if (e.code === 'Space') { e.preventDefault(); void audio.current?.unlock(); audio.current?.play('launch'); if (!game.current.over && !game.current.won) game.current.running = true } else if (key === 'p' && !e.repeat) game.current.paused = !game.current.paused; else if (key === 'r' && !e.repeat) restart(); else if (key === 'l' && !e.repeat && fireLaser(game.current.rewards)) game.current.laserShots.push({ x: game.current.paddleX + game.current.paddleWidth / 2, y: BY }) }
    const keyUp = (e: KeyboardEvent) => { const key = e.key.toLowerCase(); if (e.code === 'ArrowLeft' || key === 'a') keys.current.left = false; if (e.code === 'ArrowRight' || key === 'd') keys.current.right = false }
    const blur = () => { keys.current.left = false; keys.current.right = false }
    const visibility = () => { if (prefs.pauseWhenHidden && document.hidden) game.current.paused = true }
    el.addEventListener('keydown', keyDown); el.addEventListener('keyup', keyUp); el.addEventListener('blur', blur); document.addEventListener('visibilitychange', visibility); el.focus()
    return () => { cancelAnimationFrame(frame); el.removeEventListener('keydown', keyDown); el.removeEventListener('keyup', keyUp); el.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', visibility) }
  }, [level, onComplete, prefs, restart])
  const move = (clientX: number) => { const el = canvas.current; if (!el) return; const r = el.getBoundingClientRect(); game.current.paddleX = Math.max(0, Math.min(W - game.current.paddleWidth, (clientX - r.left) * W / r.width - game.current.paddleWidth / 2)) }
  return <canvas ref={canvas} className={css.canvas + (prefs.highContrast ? ' ' + css.highContrast : '')} width={W} height={H} tabIndex={0} aria-label="Many Brick Breaker game" onPointerDown={(e) => { e.currentTarget.focus(); pointer.current = true; move(e.clientX); void audio.current?.unlock(); audio.current?.play('launch'); game.current.running = true; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={prefs.pointer ? (e) => { if (pointer.current || e.pointerType === 'mouse') move(e.clientX) } : undefined} onPointerUp={() => { pointer.current = false }} />
}

const SIZE_KEY = 'dsh.many-brick-breaker.window-size'
type WindowSize = { width: number; height: number }
type WindowPosition = { x: number; y: number }
type ResizeEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

function initialWindowSize(): WindowSize {
  const fallback = { width: Math.min(1000, window.innerWidth - 48), height: Math.min(695, window.innerHeight - 48) }
  try {
    const saved = JSON.parse(localStorage.getItem(SIZE_KEY) ?? '') as Partial<WindowSize>
    if (typeof saved.width === 'number' && typeof saved.height === 'number') return saved as WindowSize
  } catch { /* A missing or old preference uses the viewport-sized default. */ }
  return fallback
}

export function ManyBrickBreakerAction({ wide }: SidebarFooterActionOwnerProps) {
  const [open, setOpen] = useState(false)
  const [maximized, setMaximized] = useState(false)
  const [size, setSize] = useState<WindowSize>(initialWindowSize)
  const [position, setPosition] = useState<WindowPosition>(() => ({ x: Math.max(12, window.innerWidth - Math.min(1000, window.innerWidth - 48) - 24), y: 24 }))
  const modal = useRef<HTMLElement>(null)
  useEffect(() => { if (!open) return; const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }; window.addEventListener('keydown', close); return () =>{  window.removeEventListener('keydown', close) } }, [open])
  useEffect(() => {
    if (!open || maximized || !modal.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const next = { width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) }
      setSize(next); localStorage.setItem(SIZE_KEY, JSON.stringify(next))
    })
    observer.observe(modal.current); return () =>{  observer.disconnect() }
  }, [open, maximized])
  const beginDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (maximized || (event.target as HTMLElement).closest('button')) return
    event.preventDefault()
    const startX = event.clientX, startY = event.clientY, start = position
    const onMove = (move: PointerEvent) =>{  setPosition({ x: Math.max(0, Math.min(window.innerWidth - size.width, start.x + move.clientX - startX)), y: Math.max(0, Math.min(window.innerHeight - 70, start.y + move.clientY - startY)) }) }
    const onUp = () => { window.removeEventListener('pointermove', onMove); document.body.style.userSelect = ''; document.body.style.cursor = '' }
    document.body.style.userSelect = 'none'; document.body.style.cursor = 'move'
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp, { once: true })
  }
  const beginResize = (edge: ResizeEdge, event: React.PointerEvent<HTMLSpanElement>) => {
    if (maximized) return
    event.preventDefault(); event.stopPropagation()
    const startX = event.clientX, startY = event.clientY, start = size
    const minWidth = Math.min(560, window.innerWidth - 16), minHeight = 430
    const onMove = (move: PointerEvent) => {
      const dx = move.clientX - startX, dy = move.clientY - startY
      const horizontal = edge.includes('e') ? dx : edge.includes('w') ? -dx : 0
      const vertical = edge.includes('s') ? dy : edge.includes('n') ? -dy : 0
      setSize({
        width: Math.max(minWidth, Math.min(window.innerWidth - 24, start.width + horizontal)),
        height: Math.max(minHeight, Math.min(window.innerHeight - 24, start.height + vertical)),
      })
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp)
      setSize((current) => { localStorage.setItem(SIZE_KEY, JSON.stringify(current)); return current })
      document.body.style.userSelect = ''; document.body.style.cursor = ''
    }
    document.body.style.userSelect = 'none'; document.body.style.cursor = `${edge}-resize`
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp, { once: true })
  }
  const style = maximized ? undefined : { width: size.width, height: size.height, left: position.x, top: position.y }
  const handles: ResizeEdge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']
  return <><button type="button" className={css.trigger} aria-label="Open Many Brick Breaker" title="Many Brick Breaker" onClick={() =>{  setOpen(true) }}><span aria-hidden="true">▦</span>{wide && <span>Brick Breaker</span>}</button>{open && <div className={css.windowLayer}><section role="dialog" aria-label="Many Brick Breaker" ref={modal} className={maximized ? `${css.modal} ${css.maximized}` : css.modal} style={style}><header onPointerDown={beginDrag}><div><strong>Many Brick Breaker</strong><small>Hold ←/→ or A/D to move · Space: launch · P: pause · R: restart</small></div><nav className={css.windowControls}><button type="button" onClick={() =>{  setMaximized(value => !value) }} aria-label={maximized ? 'Restore game window' : 'Maximize game window'} title={maximized ? 'Restore' : 'Maximize'}>{maximized ? '❐' : '□'}</button><button type="button" className={css.close} onClick={() =>{  setOpen(false) }} aria-label="Close Many Brick Breaker">×</button></nav></header><div className={css.gameArea}><GameShell renderGame={(level, onComplete, settings) => <GameCanvas key={level + settings.selectedDifficulty} level={level} onComplete={onComplete} settings={settings} />} /></div>{!maximized && handles.map(edge => <span key={edge} className={`${css.resizeHandle} ${css[edge]}`} onPointerDown={(event) =>{  beginResize(edge, event) }} aria-hidden="true" />)}</section></div>}</>
}

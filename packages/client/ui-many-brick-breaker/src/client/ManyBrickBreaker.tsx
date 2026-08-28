/* oxlint-disable @stylistic/max-len -- compact canvas game operations are intentionally kept together. */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { SidebarFooterActionOwnerProps } from '@deepseek-ai/dsh-client-ui-sidebar/client'
import css from './ManyBrickBreaker.module.css'

type Brick = { x: number; y: number; alive: boolean; hard: boolean; points: number; color: string }
type Game = { paddleX: number; ballX: number; ballY: number; vx: number; vy: number; running: boolean; paused: boolean; score: number; lives: number; won: boolean; over: boolean; bricks: Brick[] }
const W = 960, H = 600, PW = 170, PH = 18, BY = 550, R = 8
const PADDLE_SPEED = 430

function fresh(): Game {
  const bricks: Brick[] = []
  for (let row = 0; row < 8; row++) for (let col = 0; col < 14; col++) {
    const hard = row === 0 && col % 3 === 0
    bricks.push({ x: 32 + col * 64, y: 62 + row * 30, alive: true, hard, points: hard ? 0 : row < 3 ? 10 : 5, color: hard ? '#667085' : row < 3 ? '#ef5b5b' : '#32c57a' })
  }
  return { paddleX: (W - PW) / 2, ballX: W / 2, ballY: BY - R, vx: 220, vy: -290, running: false, paused: false, score: 0, lives: 3, won: false, over: false, bricks }
}

function resetBall(g: Game) { g.running = false; g.ballX = g.paddleX + PW / 2; g.ballY = BY - R; g.vx = 220; g.vy = -290 }

function step(g: Game, dt: number) {
  if (!g.running || g.paused || g.won || g.over) { if (!g.running) { g.ballX = g.paddleX + PW / 2; g.ballY = BY - R } return }
  g.ballX += g.vx * dt; g.ballY += g.vy * dt
  if (g.ballX < R) { g.ballX = R; g.vx = Math.abs(g.vx) }
  if (g.ballX > W - R) { g.ballX = W - R; g.vx = -Math.abs(g.vx) }
  if (g.ballY < R) { g.ballY = R; g.vy = Math.abs(g.vy) }
  if (g.ballY > H + R) { g.lives--; if (g.lives <= 0) { g.over = true; g.running = false } else resetBall(g); return }
  if (g.vy > 0 && g.ballY + R >= BY && g.ballY - R <= BY + PH && g.ballX >= g.paddleX && g.ballX <= g.paddleX + PW) {
    g.ballY = BY - R
    const offset = Math.max(-1, Math.min(1, (g.ballX - (g.paddleX + PW / 2)) / (PW / 2)))
    const speed = Math.max(340, Math.hypot(g.vx, g.vy))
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
    if (!b.hard) { b.alive = false; g.score += b.points }
    break
  }
  if (!g.bricks.some(b => b.alive && !b.hard)) { g.won = true; g.running = false }
}

function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  c.beginPath(); c.roundRect(x, y, w, h, radius)
}

function paint(c: CanvasRenderingContext2D, g: Game) {
  const grad = c.createRadialGradient(W / 2, H * .35, 20, W / 2, H * .45, 650)
  grad.addColorStop(0, '#18295a'); grad.addColorStop(.48, '#0a1733'); grad.addColorStop(1, '#040914')
  c.fillStyle = grad; c.fillRect(0, 0, W, H)

  c.save()
  for (let i = 0; i < 70; i++) {
    const x = (i * 137.5) % W, y = 55 + ((i * 83) % 480), pulse = .25 + .35 * Math.sin(i + performance.now() / 1100)
    c.fillStyle = `rgba(150,190,255,${pulse})`; c.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1)
  }
  c.restore()

  c.fillStyle = 'rgba(8,15,32,.72)'; rounded(c, 20, 16, 174, 48, 14); c.fill()
  rounded(c, W - 194, 16, 174, 48, 14); c.fill()
  c.fillStyle = '#8ea1c7'; c.font = '600 11px system-ui'; c.letterSpacing = '2px'; c.fillText('SCORE', 38, 36); c.fillText('LIVES', W - 176, 36)
  c.fillStyle = '#f8fafc'; c.font = '800 22px system-ui'; c.fillText(String(g.score).padStart(4, '0'), 38, 57)
  c.fillStyle = '#ff6b91'; c.font = '20px system-ui'; c.fillText('♥'.repeat(g.lives) + '♡'.repeat(3 - g.lives), W - 176, 57)

  for (const b of g.bricks) if (b.alive) {
    c.save(); c.shadowBlur = b.hard ? 5 : 12; c.shadowColor = b.hard ? '#93a4c3' : b.color
    const brickGrad = c.createLinearGradient(b.x, b.y, b.x, b.y + 22)
    brickGrad.addColorStop(0, b.hard ? '#a5b4cc' : b.color); brickGrad.addColorStop(1, b.hard ? '#52627d' : (b.points === 10 ? '#c73578' : '#168f8a'))
    c.fillStyle = brickGrad; rounded(c, b.x, b.y, 58, 22, 6); c.fill()
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; rounded(c, b.x + .5, b.y + .5, 57, 21, 5.5); c.stroke()
    c.fillStyle = 'rgba(255,255,255,.25)'; rounded(c, b.x + 7, b.y + 4, 26, 3, 2); c.fill(); c.restore()
  }

  c.save(); c.shadowColor = '#55c7ff'; c.shadowBlur = 20
  const paddle = c.createLinearGradient(g.paddleX, BY, g.paddleX, BY + PH); paddle.addColorStop(0, '#9be7ff'); paddle.addColorStop(1, '#2788e8')
  c.fillStyle = paddle; rounded(c, g.paddleX, BY, PW, PH, 8); c.fill(); c.restore()
  c.save(); c.shadowColor = '#fff'; c.shadowBlur = 18; c.fillStyle = '#fff'; c.beginPath(); c.arc(g.ballX, g.ballY, R, 0, Math.PI * 2); c.fill(); c.restore()

  const message: readonly [string, string] | null = g.won ? ['LEVEL CLEARED!', 'Press R to play again'] : g.over ? ['GAME OVER', 'Press R to try again'] : g.paused ? ['PAUSED', 'Press P to continue'] : !g.running ? ['READY?', 'Space or click to launch'] : null
  if (message) {
    c.fillStyle = 'rgba(4,9,20,.78)'; rounded(c, W / 2 - 190, 350, 380, 88, 20); c.fill()
    c.strokeStyle = 'rgba(94,214,255,.28)'; rounded(c, W / 2 - 190, 350, 380, 88, 20); c.stroke()
    c.textAlign = 'center'; c.fillStyle = '#f8fafc'; c.font = '800 25px system-ui'; c.fillText(message[0], W / 2, 384)
    c.fillStyle = '#7dd3fc'; c.font = '500 15px system-ui'; c.fillText(message[1], W / 2, 414); c.textAlign = 'start'
  }
}

function GameCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null), game = useRef(fresh()), pointer = useRef(false), keys = useRef({ left: false, right: false })
  const restart = useCallback(() => { game.current = fresh() }, [])
  useEffect(() => {
    const el = canvas.current; if (!el) return
    const context = el.getContext('2d'); if (!context) return
    let frame = 0, last = performance.now()
    const loop = (now: number) => { const dt = Math.min(.025, (now - last) / 1000); last = now; const direction = Number(keys.current.right) - Number(keys.current.left); if (direction) game.current.paddleX = Math.max(0, Math.min(W - PW, game.current.paddleX + direction * PADDLE_SPEED * dt)); step(game.current, dt); paint(context, game.current); frame = requestAnimationFrame(loop) }; frame = requestAnimationFrame(loop)
    const keyDown = (e: KeyboardEvent) => { const key = e.key.toLowerCase(); if (e.code === 'ArrowLeft' || key === 'a') { e.preventDefault(); keys.current.left = true } else if (e.code === 'ArrowRight' || key === 'd') { e.preventDefault(); keys.current.right = true } else if (e.code === 'Space') { e.preventDefault(); if (!game.current.over && !game.current.won) game.current.running = true } else if (key === 'p' && !e.repeat) game.current.paused = !game.current.paused; else if (key === 'r' && !e.repeat) restart() }
    const keyUp = (e: KeyboardEvent) => { const key = e.key.toLowerCase(); if (e.code === 'ArrowLeft' || key === 'a') keys.current.left = false; if (e.code === 'ArrowRight' || key === 'd') keys.current.right = false }
    const blur = () => { keys.current.left = false; keys.current.right = false }
    el.addEventListener('keydown', keyDown); el.addEventListener('keyup', keyUp); el.addEventListener('blur', blur); el.focus()
    return () => { cancelAnimationFrame(frame); el.removeEventListener('keydown', keyDown); el.removeEventListener('keyup', keyUp); el.removeEventListener('blur', blur) }
  }, [restart])
  const move = (clientX: number) => { const el = canvas.current; if (!el) return; const r = el.getBoundingClientRect(); game.current.paddleX = Math.max(0, Math.min(W - PW, (clientX - r.left) * W / r.width - PW / 2)) }
  return <canvas ref={canvas} className={css.canvas} width={W} height={H} tabIndex={0} aria-label="Many Brick Breaker game" onPointerDown={(e) => { e.currentTarget.focus(); pointer.current = true; move(e.clientX); game.current.running = true; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={(e) => { if (pointer.current || e.pointerType === 'mouse') move(e.clientX) }} onPointerUp={() => { pointer.current = false }} />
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
  return <><button type="button" className={css.trigger} aria-label="Open Many Brick Breaker" title="Many Brick Breaker" onClick={() =>{  setOpen(true) }}><span aria-hidden="true">▦</span>{wide && <span>Brick Breaker</span>}</button>{open && <div className={css.windowLayer}><section role="dialog" aria-label="Many Brick Breaker" ref={modal} className={maximized ? `${css.modal} ${css.maximized}` : css.modal} style={style}><header onPointerDown={beginDrag}><div><strong>Many Brick Breaker</strong><small>Hold ←/→ or A/D to move · Space: launch · P: pause · R: restart</small></div><nav className={css.windowControls}><button type="button" onClick={() =>{  setMaximized(value => !value) }} aria-label={maximized ? 'Restore game window' : 'Maximize game window'} title={maximized ? 'Restore' : 'Maximize'}>{maximized ? '❐' : '□'}</button><button type="button" className={css.close} onClick={() =>{  setOpen(false) }} aria-label="Close Many Brick Breaker">×</button></nav></header><div className={css.gameArea}><GameCanvas /></div>{!maximized && handles.map(edge => <span key={edge} className={`${css.resizeHandle} ${css[edge]}`} onPointerDown={(event) =>{  beginResize(edge, event) }} aria-hidden="true" />)}</section></div>}</>
}

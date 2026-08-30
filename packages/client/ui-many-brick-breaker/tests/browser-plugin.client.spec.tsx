// @vitest-environment jsdom
import { Context } from '@deepseek-ai/cordis'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SlotRegistry } from '@deepseek-ai/dsh-client-runtime/client'
import { apply, inject } from '../src/client/index.ts'
import { ManyBrickBreakerAction } from '../src/client/ManyBrickBreaker.tsx'

afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks() })

async function bench() {
  const ctx = new Context()
  await ctx.plugin(SlotRegistry).await()
  const slots = ctx.get('slots') as SlotRegistry
  const disposeHole = slots.register({
    name: 'root',
    children: { 'sidebar.footer.action': { kind: 'many', scope: 'root' } },
  } as never, () => null)
  return { ctx, slots, disposeHole }
}

describe('ManyBrickBreaker client plugin', () => {
  it('declares only slots and owns one removable sidebar action', async () => {
    expect(inject).toEqual(['slots'])
    const subject = await bench()
    const fiber = subject.ctx.plugin({ inject: [...inject], apply })
    await fiber.await()
    const entries = subject.slots.entries('sidebar.footer.action')
    expect(entries).toHaveLength(1)
    await fiber.dispose()
    expect(subject.slots.entries('sidebar.footer.action')).toHaveLength(0)
    subject.disposeHole()
  })

  it('opens a pointer-pass-through game window and closes it accessibly', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1)
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
    const ui = render(<ManyBrickBreakerAction wide />)
    expect(ui.queryByRole('dialog')).toBeNull()
    fireEvent.click(ui.getByRole('button', { name: 'Open Many Brick Breaker' }))
    expect(ui.getByRole('dialog', { name: 'Many Brick Breaker' })).toBeTruthy()
    fireEvent.click(ui.getByRole('button', { name: 'Play' }))
    expect(ui.getByLabelText('Many Brick Breaker game').getAttribute('tabindex')).toBe('0')
    fireEvent.click(ui.getByRole('button', { name: 'Close Many Brick Breaker' }))
    expect(ui.queryByRole('dialog')).toBeNull()
  })

  it('supports Escape, maximize/restore, and persisted safe window sizes', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1)
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
    localStorage.setItem('dsh.many-brick-breaker.window-size', JSON.stringify({ width: 760, height: 540 }))
    const ui = render(<ManyBrickBreakerAction wide={false} />)
    fireEvent.click(ui.getByRole('button', { name: 'Open Many Brick Breaker' }))
    const dialog = ui.getByRole('dialog')
    expect(dialog.getAttribute('style')).toContain('width: 760px')
    fireEvent.click(ui.getByRole('button', { name: 'Maximize game window' }))
    expect(ui.getByRole('button', { name: 'Restore game window' })).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(ui.queryByRole('dialog')).toBeNull()
  })
})

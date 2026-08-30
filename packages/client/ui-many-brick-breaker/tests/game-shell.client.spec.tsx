// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GameShell } from '../src/client/GameShell.tsx'
import { PROGRESS_KEY } from '../src/client/progress.ts'
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks() })
describe('ManyBrickBreaker navigation shell', () => {
  it('shows menu, level cards and blocks locked levels', () => {
    const ui = render(<GameShell renderGame={(level, _complete, _settings) => <output>playing {level}</output>} />)
    expect(ui.getByRole('button', { name: 'Play' })).toBeTruthy(); fireEvent.click(ui.getByRole('button', { name: 'Level Select' })); expect(ui.getByLabelText('Level Select')).toBeTruthy(); expect(ui.getByRole('button', { name: /Level 1, Rectangle/ }).hasAttribute('disabled')).toBe(false); expect(ui.getByRole('button', { name: /Level 2, Pyramid, locked/ }).hasAttribute('disabled')).toBe(true); fireEvent.click(ui.getByRole('button', { name: /Level 1, Rectangle/ })); expect(ui.getByText('playing 1')).toBeTruthy()
  })
  it('loads Continue and reset progress safely', () => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: 1, unlockedLevel: 3, levels: {} })); vi.spyOn(window, 'confirm').mockReturnValue(true); const ui = render(<GameShell renderGame={(level, _complete, _settings) => <output>playing {level}</output>} />); fireEvent.click(ui.getByRole('button', { name: 'Continue' })); expect(ui.getByText('playing 3')).toBeTruthy(); fireEvent.click(ui.getByRole('button', { name: '← Levels' })); fireEvent.click(ui.getByRole('button', { name: '← Menu' })); fireEvent.click(ui.getByRole('button', { name: 'Reset Progress' })); expect(localStorage.getItem(PROGRESS_KEY)).toBeNull()
  })
})

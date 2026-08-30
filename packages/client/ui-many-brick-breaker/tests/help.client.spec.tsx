// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { HelpScreen } from '../src/client/HelpScreen.tsx'
afterEach(cleanup)
describe('accessible help', () => { it('documents controls and every mechanic and returns', () => { let back=false; const ui=render(<HelpScreen onBack={() => { back=true }} />); expect(ui.getByLabelText('How to play')).toBeTruthy(); expect(ui.getByText(/fire laser ammo/)).toBeTruthy(); expect(ui.getByText('Indestructible metal')).toBeTruthy(); expect(ui.getByText(/Shield, Piercing/)).toBeTruthy(); fireEvent.click(ui.getByRole('button',{ name:'← Menu' })); expect(back).toBe(true) }) })

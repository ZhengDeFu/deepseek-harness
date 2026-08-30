import { useState } from 'react'
import { LEVELS } from './levels.ts'
import { completeLevel, loadProgress, resetProgress, saveProgress } from './progress.ts'
import type { CompletionSummary } from './completion.ts'
import css from './ManyBrickBreaker.module.css'
import { defaultSettings, loadSettings, saveSettings, type Settings } from './settings.ts'
import { SettingsPanel } from './SettingsPanel.tsx'
import { HelpScreen } from './HelpScreen.tsx'

/* oxlint-disable @stylistic/max-len -- compact screen rendering branches. */
type Screen = 'menu' | 'levels' | 'game' | 'complete' | 'settings' | 'help'
export function GameShell({ renderGame }: { renderGame: (level: number, onComplete: (summary: CompletionSummary) => void, settings: Settings) => React.ReactNode }) {
  const [screen, setScreen] = useState<Screen>('menu'), [selected, setSelected] = useState(1), [summary, setSummary] = useState<CompletionSummary | null>(null)
  const [progress, setProgress] = useState(() => loadProgress(localStorage)), [settings, setSettings] = useState(() => loadSettings(localStorage))
  const changeSettings = (next: Settings) => { saveSettings(localStorage, next); setSettings(next) }
  const finish = (value: CompletionSummary) => { const level = LEVELS[value.level - 1]; if (!level) return; const next = completeLevel(progress, value.level, value.totalScore, value.elapsed, level.threshold1, level.threshold2, value.noMissBonus > 0); saveProgress(localStorage, next); setProgress(next); setSummary(value); setScreen('complete') }
  if (screen === 'game') return <div className={css.shell}><div className={css.gameToolbar}><button type="button" onClick={() => setScreen('levels')}>← Levels</button><strong>Level {selected}: {LEVELS[selected - 1]?.name}</strong></div>{renderGame(selected, finish, settings)}</div>
  if (screen === 'complete' && summary) return <section className={css.screen} aria-label="Level complete"><div className={css.hero}><span>{'★'.repeat(summary.stars)}</span><h1>Level Cleared!</h1><p>Score {summary.totalScore} · Time {Math.ceil(summary.elapsed)}s · Lives {summary.lives}</p><p>Lives +{summary.livesBonus} · Time +{summary.timeBonus} · No miss +{summary.noMissBonus}</p></div><nav className={css.menu}><button type="button" onClick={() => setScreen('game')}>Replay</button>{selected < LEVELS.length && <button type="button" onClick={() => { setSelected(selected + 1); setScreen('game') }}>Next Level</button>}<button type="button" onClick={() => setScreen('levels')}>Level Select</button></nav></section>
  if (screen === 'help') return <HelpScreen onBack={() => setScreen('menu')} />
  if (screen === 'settings') return <SettingsPanel value={settings} onChange={changeSettings} onBack={() => setScreen('menu')} />
  if (screen === 'levels') return <section className={css.screen} aria-label="Level Select"><header><button type="button" onClick={() => setScreen('menu')}>← Menu</button><h2>Level Select</h2></header><div className={css.levelGrid}>{LEVELS.map((level) => { const locked = level.id > progress.unlockedLevel, result = progress.levels[String(level.id)], status = locked ? 'locked' : String(result?.stars ?? 0) + ' stars, high score ' + String(result?.highScore ?? 0); return <button type="button" key={level.id} disabled={locked} aria-label={'Level ' + level.id + ', ' + level.name + ', ' + status} onClick={() => { setSelected(level.id); setScreen('game') }}><b>{locked ? '🔒' : level.id}</b><span>{level.name}</span><small>{status}</small></button> })}</div></section>
  return <section className={css.screen} aria-label="Many Brick Breaker menu"><div className={css.hero}><span>▦</span><h1>Many Brick Breaker</h1><p>Break every destructible brick while keeping DSH available.</p></div><nav className={css.menu}><button type="button" onClick={() => { setSelected(Math.min(progress.unlockedLevel, 10)); setScreen('game') }}>{progress.unlockedLevel > 1 ? 'Continue' : 'Play'}</button><button type="button" onClick={() => setScreen('levels')}>Level Select</button><button type="button" onClick={() => setScreen('settings')}>Settings</button><button type="button" onClick={() => setScreen('help')}>How to Play</button><button type="button" onClick={() => { if (window.confirm('Reset all progress and settings?')) { setProgress(resetProgress(localStorage)); const defaults = defaultSettings(); saveSettings(localStorage, defaults); setSettings(defaults) } }}>Reset Progress</button></nav></section>
}

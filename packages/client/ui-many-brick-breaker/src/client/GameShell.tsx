import { useState } from 'react'
import { LEVELS } from './levels.ts'
import { loadProgress, resetProgress } from './progress.ts'
import css from './ManyBrickBreaker.module.css'

type Screen = 'menu' | 'levels' | 'game'
export function GameShell({ renderGame }: { renderGame: (level: number) => React.ReactNode }) {
  const [screen, setScreen] = useState<Screen>('menu'), [selected, setSelected] = useState(1)
  const [progress, setProgress] = useState(() => loadProgress(localStorage))
  if (screen === 'game') return <div className={css.shell}><div className={css.gameToolbar}><button type="button" onClick={() => setScreen('levels')}>← Levels</button><strong>Level {selected}: {LEVELS[selected - 1]?.name}</strong></div>{renderGame(selected)}</div>
  if (screen === 'levels') return <section className={css.screen} aria-label="Level Select"><header><button type="button" onClick={() => setScreen('menu')}>← Menu</button><h2>Level Select</h2></header><div className={css.levelGrid}>{LEVELS.map((level) => { const locked = level.id > progress.unlockedLevel, result = progress.levels[String(level.id)], status = locked ? 'locked' : String(result?.stars ?? 0) + ' stars, high score ' + String(result?.highScore ?? 0); return <button type="button" key={level.id} disabled={locked} aria-label={'Level ' + level.id + ', ' + level.name + ', ' + status} onClick={() => { setSelected(level.id); setScreen('game') }}><b>{locked ? '🔒' : level.id}</b><span>{level.name}</span><small>{status}</small></button> })}</div></section>
  return <section className={css.screen} aria-label="Many Brick Breaker menu"><div className={css.hero}><span>▦</span><h1>Many Brick Breaker</h1><p>Break every destructible brick while keeping DSH available.</p></div><nav className={css.menu}><button type="button" onClick={() => { setSelected(Math.min(progress.unlockedLevel, 10)); setScreen('game') }}>{progress.unlockedLevel > 1 ? 'Continue' : 'Play'}</button><button type="button" onClick={() => setScreen('levels')}>Level Select</button><button type="button" onClick={() => { if (window.confirm('Reset all progress?')) setProgress(resetProgress(localStorage)) }}>Reset Progress</button></nav></section>
}

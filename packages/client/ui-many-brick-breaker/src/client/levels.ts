/* oxlint-disable @stylistic/max-len, typescript/no-non-null-assertion -- compact deterministic fixture generator. */
export const LEVEL_TOKENS = '.123XEMH' as const
export type LevelDefinition = { id: number; name: string; rows: readonly string[]; threshold1: number; threshold2: number; parSeconds: number; ballMultiplier: number; dropChance: number }
const NAMES = ['Rectangle','Pyramid','Diamond','Heart','Smile','Tunnel','Islands','Checker','Spiral','Finale'] as const
function layout(id: number): string[] {
  const rows = Array.from({ length: 8 }, () => '.'.repeat(12).split(''))
  for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) if ((x + y + id) % 3 !== 0) rows[y]![x] = String(1 + (id + y) % 3)
  if (id >= 4) rows[1]![id % 12] = 'E'
  if (id >= 6) rows[2]![(id + 2) % 12] = 'M'
  if (id >= 8) rows[3]![(id + 4) % 12] = 'H'
  if (id === 10) for (let x = 0; x < 12; x += 3) rows[4]![x] = 'X'
  return rows.map(row => row.join(''))
}
export const LEVELS: readonly LevelDefinition[] = NAMES.map((name, index) => { const id = index + 1; return { id, name, rows: layout(id), threshold1: 1200 + id * 300, threshold2: 2200 + id * 500, parSeconds: 120 + id * 12, ballMultiplier: .9 + index * .035, dropChance: .30 - index * .012 } })
export function validateLevels(levels: readonly LevelDefinition[]): void {
  const ids = new Set<number>()
  for (const level of levels) {
    if (ids.has(level.id) || !level.name || level.rows.length !== 8 || level.threshold1 <= 0 || level.threshold2 <= level.threshold1) throw new Error(`Invalid level ${level.id}`)
    ids.add(level.id); let breakable = false
    for (const row of level.rows) { if (row.length !== 12) throw new Error(`Invalid row width in level ${level.id}`); for (const token of row) { if (!LEVEL_TOKENS.includes(token)) throw new Error(`Invalid token ${token}`); if ('123EMH'.includes(token)) breakable = true } }
    if (!breakable) throw new Error(`Level ${level.id} is unwinnable`)
  }
}
validateLevels(LEVELS)

// Pixel crabs and their hats. Own drawings: a nod to the terracotta mascot, not a copy of it.
export type CrabId = 'klotz' | 'schere' | 'rund'
export type HatId = 'keiner' | 'samichlaus' | 'kopfhoerer' | 'zauberer' | 'helm' | 'koch' | 'krone'

// '#' shell, 'd' shaded shell, 'E' eye. Every crab is 16 wide.
export const CRABS: Record<CrabId, { label: string; top: number; rows: string[] }> = {
  klotz: {
    label: 'Klotz',
    top: 1,
    rows: [
      '##............##',
      '#..##########..#',
      '##.##########.##',
      '.####E####E####.',
      '...##E####E##...',
      '...##########...',
      '...dddddddddd...',
      '...#..#..#..#...',
      '...#..#..#..#...',
    ],
  },
  schere: {
    label: 'Schere',
    top: 2,
    rows: [
      '#.#.E......E.#.#',
      '###.#......#.###',
      '.#..########..#.',
      '.##############.',
      '...##########...',
      '...dddddddddd...',
      '..#.#.#..#.#.#..',
      '..#.#......#.#..',
    ],
  },
  rund: {
    label: 'Rund',
    top: 2,
    rows: [
      '....E......E....',
      '##..#......#..##',
      '#...########...#',
      '##.##########.##',
      '.##############.',
      '..############..',
      '..dddddddddddd..',
      '...dddddddddd...',
      '..#..#....#..#..',
    ],
  },
}

type Hat = { label: string; x: number; sink: number; rows: string[] }
// x is the left column, sink how many rows the hat reaches over the shell.
export const HATS: Record<HatId, Hat> = {
  keiner: { label: 'Kein Hut', x: 0, sink: 0, rows: [] },
  samichlaus: { label: 'Samichlaus', x: 5, sink: 0, rows: ['...rr.', '..rrrr', '.rrrrw', 'wwwwww'] },
  kopfhoerer: { label: 'Kopfhörer', x: 2, sink: 3, rows: ['..kkkkkkkk..', '.k........k.', 'bb........bb', 'bb........bb'] },
  zauberer: { label: 'Zauberhut', x: 4, sink: 0, rows: ['....p...', '...pp...', '..ppyp..', '..pppp..', 'pppppppp'] },
  helm: { label: 'Bauhelm', x: 4, sink: 0, rows: ['...yy...', '..yyyy..', '.yyoyyy.', 'yyyyyyyy'] },
  koch: { label: 'Kochmütze', x: 5, sink: 0, rows: ['.wwww.', 'wwwwww', '.wwww.', '.gggg.'] },
  krone: { label: 'Krone', x: 5, sink: 0, rows: ['y.yy.y', 'yyyyyy', 'yoyyoy'] },
}

export const CRAB_COLORS = {
  terrakotta: { label: 'Terrakotta', base: '#d97757', shade: '#b85c3e' },
  meer: { label: 'Meer', base: '#4f9da6', shade: '#377780' },
  moos: { label: 'Moos', base: '#7fa35b', shade: '#5f8040' },
  flieder: { label: 'Flieder', base: '#a08bd0', shade: '#7c67ad' },
  gold: { label: 'Gold', base: '#e0b04c', shade: '#b98a2c' },
} as const
export type CrabColorId = keyof typeof CRAB_COLORS

const INK: Record<string, string> = {
  E: '#1f1a17', r: '#c8372d', w: '#fbf7ef', g: '#cfc8ba', k: '#2b2a33', b: '#6fb3c8', p: '#5b4a9c', y: '#f2c14e', o: '#cf8f2a',
}

/** Rows of characters as rects, one per run of a color. */
export function pixels(rows: string[], x0: number, y0: number, ink: Record<string, string>): string {
  let out = ''
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const c = row[x] as string
      let n = 1
      while (row[x + n] === c) n += 1
      if (c !== '.') out += `<rect x="${x0 + x}" y="${y0 + y}" width="${n}" height="1" fill="${ink[c] ?? '#f0f'}"/>`
      x += n
    }
  })
  return out
}

/** One crab as a group in a 16 by 15 box, its feet on row 15. */
export function crab(id: CrabId, hatId: HatId, color: CrabColorId): string {
  const body = CRABS[id]
  const hat = HATS[hatId]
  const tone = CRAB_COLORS[color]
  const y = 15 - body.rows.length
  const ink = { ...INK, '#': tone.base, d: tone.shade }
  return pixels(body.rows, 0, y, ink) + pixels(hat.rows, hat.x, y + body.top - hat.rows.length + hat.sink, ink)
}

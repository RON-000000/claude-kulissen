import { crab, pixels } from './sprites'
import type { CrabColorId, CrabId, HatId } from './sprites'

export type LookId = 'nachtschicht' | 'winter' | 'pixelwelt' | 'ruhe' | 'werkstatt'
export type SceneSettings = { look: LookId; crab: CrabId | 'keine'; hat: HatId; color: CrabColorId; motion: boolean; isBusy: boolean }

const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`
const box = (x: number, y: number, w: number, h: number, cls: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"/>`

/** A steady stream of numbers from 0 to 1, the same on every draw. */
function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

const COMMON =
  '@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1px)}}' +
  '@keyframes glow{0%,100%{opacity:1}50%{opacity:.55}}' +
  '.bob{animation:bob 1.6s steps(2) infinite}.glow{animation:glow 5s ease-in-out infinite}'

/** The crab, bobbing at work and holding still with a speech mark when it waits. */
function mascot(s: SceneSettings, x: number, y: number, scale: number): string {
  if (s.crab === 'keine') return ''
  const mark = s.isBusy ? '' : `<g class="glow">${pixels(['.wwww.', 'wwrrww', 'wwrrww', 'wwwwww', 'wwrrww', '.wwww.', '..w...'], 16, -3, { w: '#fbf7ef', r: '#c8372d' })}</g>`
  return `<g transform="translate(${x} ${y}) scale(${scale})" shape-rendering="crispEdges"><g${s.isBusy ? ' class="bob"' : ''}>${crab(s.crab, s.hat, s.color)}</g>${mark}</g>`
}

/** Art pinned to the lower right corner, kept whole on any window. */
const corner = (w: number, h: number, art: string) =>
  `<svg x="50%" y="30%" width="50%" height="56%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMaxYMax meet" overflow="visible">${art}</svg>`

function falling(count: number, seed: number, cls: string, w: number, h: number): string {
  const r = seeded(seed)
  let out = ''
  for (let i = 0; i < count; i += 1) {
    const x = Math.floor(r() * 240) * 2
    const y = Math.floor(r() * 150) * 2
    out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}${i % 3}"/><rect x="${x}" y="${y - 300}" width="${w}" height="${h}" class="${cls}${i % 3}"/>`
  }
  return out
}

function nachtschicht(s: SceneSettings): string {
  const r = seeded(11)
  let city = ''
  for (let x = 0; x < 480; x += 28) {
    const h = 50 + Math.floor(r() * 12) * 8
    city += rect(x, 220 - h, 26, h, r() > 0.5 ? '#1f2440' : '#262c4c')
    for (let wy = 226 - h; wy < 212; wy += 10) for (let wx = x + 4; wx < x + 22; wx += 8) if (r() > 0.72) city += rect(wx, wy, 4, 4, r() > 0.5 ? '#e8b866' : '#8c7a86')
  }
  const frame = [0, 156, 316, 472].map(x => rect(x, 0, 8, 226, '#3a2a33')).join('') + rect(0, 106, 480, 5, '#3a2a33') + rect(0, 220, 480, 8, '#4a3540')
  const room = rect(0, 228, 480, 72, '#2a1f2b') + rect(0, 262, 480, 38, '#5a3b34') + rect(0, 262, 480, 3, '#7a5044')
  const desk =
    `<g class="glow"><rect x="20" y="24" width="52" height="56" fill="#f2c17a" opacity=".12"/><rect x="28" y="34" width="36" height="46" fill="#f2c17a" opacity=".16"/></g>` +
    rect(34, 22, 24, 4, '#e7a15a') + rect(30, 26, 32, 5, '#e7a15a') + rect(34, 31, 24, 2, '#ffe3a8') + rect(45, 12, 3, 10, '#8a5b48') + rect(20, 12, 28, 3, '#8a5b48') + rect(20, 12, 3, 66, '#8a5b48') + rect(12, 76, 20, 4, '#8a5b48') +
    rect(130, 70, 12, 10, '#ece4d6') + rect(142, 72, 3, 5, '#ece4d6') +
    `<g class="glow">${rect(133, 62, 2, 5, '#cfc6d6')}${rect(137, 58, 2, 6, '#cfc6d6')}</g>` +
    mascot(s, 58, 35, 3) + rect(107, 78, 14, 2, '#6d7388') + rect(119, 64, 2, 14, '#8d93a8') + rect(0, 80, 400, 6, '#7a5044') + rect(0, 86, 400, 90, '#5a3b34')
  return rect(0, 0, 480, 300, '#151a33') + rect(0, 120, 480, 100, '#1b2140') + city + falling(60, 5, 'rain', 1, 8) + frame + room + corner(150, 110, desk)
}
const RAIN_CSS = '@keyframes rain{to{transform:translateY(300px)}}[class^=rain]{fill:#8fa3d8;opacity:.35}.rain0{animation:rain 5s linear infinite}.rain1{animation:rain 6.5s linear infinite}.rain2{animation:rain 8s linear infinite}'

function winter(s: SceneSettings): string {
  const r = seeded(23)
  let far = ''
  for (let x = -10; x < 480; x += 22) {
    const h = 5 + Math.floor(r() * 4)
    for (let i = 0; i < h; i += 1) far += rect(x + 12 - i * 2, 204 - h * 6 + i * 6, 4 + i * 4, 6, i % 3 === 0 ? '#33506a' : '#23405a')
  }
  let tree = ''
  const lamps = ['#f2c14e', '#e2574c', '#7cc5d9']
  for (let i = 0; i < 14; i += 1) {
    const step = i % 5
    const w = 8 + step * 7 + Math.floor(i / 5) * 9
    tree += rect(40 - w / 2, 14 + i * 5, w, 5, step === 0 ? '#e9f1f5' : i % 2 ? '#2f7a55' : '#276a49')
    if (i > 0) tree += `<g class="lamp${i % 3}">${rect(40 - w / 2 + 2 + ((i * 13) % Math.max(4, w - 6)), 15 + i * 5, 3, 3, lamps[i % 3] as string)}</g>`
  }
  const star = pixels(['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'], 0, 0, { y: '#f7d774' })
  const gifts = rect(66, 78, 16, 12, '#c8372d') + rect(73, 78, 3, 12, '#f7e7c0') + rect(6, 80, 14, 10, '#4f7fb5') + rect(12, 80, 3, 10, '#f7e7c0')
  const art = rect(36, 84, 8, 8, '#6b4632') + tree + `<g class="glow" transform="translate(35 4) scale(2)">${star}</g>` + gifts + mascot({ ...s }, 90, 45, 3) + rect(0, 90, 400, 4, '#f3f7fa') + rect(0, 94, 400, 90, '#b9cddd')
  return rect(0, 0, 480, 300, '#14233b') + rect(0, 90, 480, 80, '#1a2e4a') + rect(70, 34, 24, 24, '#f3ecd2') + rect(66, 38, 32, 16, '#f3ecd2') + far + rect(0, 204, 480, 96, '#b9cddd') + rect(0, 204, 480, 4, '#eef4f8') + falling(70, 9, 'snow', 2, 2) + corner(160, 110, art)
}
const SNOW_CSS = '@keyframes snow{to{transform:translate(14px,300px)}}[class^=snow]{fill:#fff;opacity:.75}.snow0{animation:snow 22s linear infinite}.snow1{animation:snow 30s linear infinite}.snow2{animation:snow 40s linear infinite}.lamp0{animation:glow 4s ease-in-out infinite}.lamp1{animation:glow 5s ease-in-out -2s infinite}.lamp2{animation:glow 6s ease-in-out -3s infinite}'

function pixelwelt(s: SceneSettings): string {
  let hills = ''
  for (let x = 0; x < 480; x += 12) {
    const a = 170 - Math.round(Math.sin(x / 62) * 3 + Math.sin(x / 27) * 1.4) * 8
    const b = 214 - Math.round(Math.sin(x / 48 + 2) * 2) * 8
    hills += box(x, a, 12, 300 - a, 'far') + box(x, b, 12, 8, 'grass') + box(x, b + 8, 12, 300 - b, 'soil')
    if ((x / 12) % 5 === 2) hills += box(x, b + 24, 12, 12, 'stone')
  }
  const cloud = (x: number, y: number) => box(x, y, 60, 10, 'cloud') + box(x + 12, y - 8, 30, 8, 'cloud')
  const r = seeded(7)
  let stars = ''
  for (let i = 0; i < 34; i += 1) stars += box(Math.floor(r() * 120) * 4, Math.floor(r() * 34) * 4, 2, 2, 'star')
  const ground = box(0, 90, 400, 4, 'grass') + box(0, 94, 400, 90, 'soil')
  const wood = box(20, 58, 8, 32, 'trunk') + box(4, 26, 40, 24, 'leaf') + box(12, 16, 24, 10, 'leaf') + box(12, 50, 24, 8, 'leaf')
  return box(0, 0, 480, 300, 'sky') + stars + box(84, 34, 28, 28, 'orb') + `<g class="drift">${cloud(40, 74)}${cloud(230, 48)}${cloud(390, 88)}${cloud(-440, 74)}${cloud(-250, 48)}${cloud(-90, 88)}</g>` + hills + corner(144, 110, ground + wood + mascot(s, 68, 45, 3))
}
const PIXEL_CSS =
  '.sky{fill:#a9d8ec}.star{fill:none}.orb{fill:#ffe08a}.cloud{fill:#f7fbfd}.far{fill:#8cbf9b}.grass{fill:#6fae55}.soil{fill:#a47a52}.stone{fill:#9a948c}.leaf{fill:#4f8f45}.trunk{fill:#7a5638}' +
  '@media (prefers-color-scheme:dark){.sky{fill:#161c38}.star{fill:#dfe6ff}.orb{fill:#e9e6d2}.cloud{fill:#2a3358}.far{fill:#1f3a45}.grass{fill:#2f5f42}.soil{fill:#4a3a35}.stone{fill:#4d4c55}.leaf{fill:#24503a}.trunk{fill:#3f2e28}}' +
  '@keyframes drift{to{transform:translateX(480px)}}.drift{animation:drift 180s linear infinite}'

function ruhe(s: SceneSettings): string {
  const wave = (y: number, cls: string, lift: number) => `<path class="${cls}" d="M-60 ${y}C60 ${y - lift} 180 ${y + lift} 300 ${y}S480 ${y - lift} 560 ${y}V320H-60Z"/>`
  return box(0, 0, 480, 300, 'base') + `<circle class="disc" cx="392" cy="96" r="42"/>` + `<g class="sway">${wave(190, 'w1', 22)}</g><g class="sway2">${wave(222, 'w2', 16)}</g>` + wave(256, 'w3', 10) + (s.crab === 'keine' ? '' : corner(100, 76, mascot(s, 40, 38, 2)))
}
const RUHE_CSS =
  '.base{fill:#eef0ea}.disc{fill:#e6d9c3}.w1{fill:#dfe5dc}.w2{fill:#cfd9d0}.w3{fill:#bdcbc3}' +
  '@media (prefers-color-scheme:dark){.base{fill:#171c1b}.disc{fill:#2c322d}.w1{fill:#1c2322}.w2{fill:#212b29}.w3{fill:#283431}}' +
  '@keyframes sway{0%,100%{transform:translateX(-14px)}50%{transform:translateX(14px)}}.sway{animation:sway 48s ease-in-out infinite}.sway2{animation:sway 36s ease-in-out -12s infinite}'

function werkstatt(s: SceneSettings): string {
  let grid = ''
  for (let x = 0; x <= 480; x += 10) grid += `<path class="${x % 50 ? 'g' : 'G'}" d="M${x} 0V300"/>`
  for (let y = 0; y <= 300; y += 10) grid += `<path class="${y % 50 ? 'g' : 'G'}" d="M0 ${y}H480"/>`
  const gear = (cx: number, cy: number, r: number, cls: string) => {
    const teeth = Array.from({ length: 12 }, (_, i) => `<path d="M${cx} ${cy - r}v-6" transform="rotate(${i * 30} ${cx} ${cy})"/>`).join('')
    return `<g class="ink ${cls}" style="transform-origin:${cx}px ${cy}px"><circle cx="${cx}" cy="${cy}" r="${r}"/><circle cx="${cx}" cy="${cy}" r="${r / 3}"/>${teeth}</g>`
  }
  const plan = `<g class="ink"><path d="M6 86H60M6 82V90M60 82V90M70 28V78M66 28H74M66 78H74"/><path d="M2 100H148V72H92V100M92 86H148M120 86V100"/></g>` +
    `<text class="lbl" x="20" y="95">16 px</text><text class="lbl" x="74" y="55">15 px</text><text class="lbl" x="96" y="81">KULISSE 05</text><text class="lbl" x="96" y="95">M 1:3</text>`
  return box(0, 0, 480, 300, 'paper') + grid + gear(70, 86, 34, 'turn') + gear(123, 122, 22, 'back') + `<path class="ink" d="M30 230H150M30 226V234M150 226V234"/>` + corner(150, 104, plan + mascot(s, 9, 33, 3))
}
const PLAN_CSS =
  '.paper{fill:#e9eef2}.g,.G,.ink{fill:none}.g{stroke:#cfdae3;stroke-width:.4}.G{stroke:#b4c6d4;stroke-width:.6}.ink{stroke:#3f6c8f;stroke-width:1}.lbl{fill:#3f6c8f;font:6px monospace}' +
  '@media (prefers-color-scheme:dark){.paper{fill:#12304a}.g{stroke:#1b3f5e}.G{stroke:#26557b}.ink{stroke:#9cc7e6}.lbl{fill:#9cc7e6}}' +
  '@keyframes turn{to{transform:rotate(360deg)}}.turn{animation:turn 90s linear infinite}.back{animation:turn 58s linear infinite reverse}'

const DRAW: Record<LookId, { art: (s: SceneSettings) => string; css: string }> = {
  nachtschicht: { art: nachtschicht, css: RAIN_CSS },
  winter: { art: winter, css: SNOW_CSS },
  pixelwelt: { art: pixelwelt, css: PIXEL_CSS },
  ruhe: { art: ruhe, css: RUHE_CSS },
  werkstatt: { art: werkstatt, css: PLAN_CSS },
}

export function scene(s: SceneSettings): string {
  const { art, css } = DRAW[s.look]
  const still = s.motion ? '' : '*{animation:none!important}'
  const crisp = s.look === 'ruhe' || s.look === 'werkstatt' ? '' : ' shape-rendering="crispEdges"'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice"${crisp}><style>${COMMON}${css}${still}</style>${art(s)}</svg>`
}

import { gearArt } from './costumes'
import type { Gear } from './costumes'
import { figure } from './figure'
import type { Outfit, Pose } from './figure'

// The words sit in a column over the middle, about x 118 to 364 of the 480 wide picture, and a narrow window crops
// both ends. So what is worth seeing stands at x 54 to 114 and 366 to 428, and the middle stays calm.
export type LookId = 'nachtschicht' | 'winter' | 'pixelwelt' | 'ruhe' | 'werkstatt' | 'bergsee' | 'polarlicht' | 'weltall' | 'unterwasser' | 'herbstwald' | 'eigenes'
export type SceneSettings = {
  look: LookId; crab?: Outfit; pose?: Pose; gear?: Gear; motion: boolean; isBusy: boolean
  /** The drawing of one's own picture, and whether its pixels are smoothed. */
  photo?: string; isSoft?: boolean
}

const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`
const box = (x: number, y: number, w: number, h: number, cls: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"/>`
const isMiddle = (x: number) => x > 112 && x < 364

/** A steady stream of numbers from 0 to 1, the same on every draw. */
function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/** Pixel art from rows of characters. */
function art(rows: string[], x0: number, y0: number, size: number, ink: Record<string, string>): string {
  let out = ''
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const c = row[x] as string
      let n = 1
      while (row[x + n] === c) n += 1
      if (c !== '.') out += rect(x0 + x * size, y0 + y * size, n * size, size, ink[c] ?? '#f0f')
      x += n
    }
  })
  return out
}

/** The crab with its feet on `ground`, at work while Claude works. */
function crab(s: SceneSettings, x: number, ground: number, scale: number, work: Pose, rest: Pose): string {
  if (!s.crab) return ''
  const svg = figure(s.pose ?? (s.isBusy ? work : rest), s.crab, s.motion, gearArt(s.gear, s.isBusy))
  return svg.replace('<svg xmlns="http://www.w3.org/2000/svg" ', `<svg x="${x}" y="${ground - 16 * scale}" width="${20 * scale}" height="${16 * scale}" `)
}

function falling(count: number, seed: number, cls: string, w: number, h: number): string {
  const r = seeded(seed)
  let out = ''
  for (let i = 0; i < count; i += 1) {
    const x = Math.floor(r() * 240) * 2
    const y = Math.floor(r() * 150) * 2
    out += box(x, y, w, h, `${cls}${i % 3}`) + box(x, y - 300, w, h, `${cls}${i % 3}`)
  }
  return out
}
const stars = (count: number, seed: number, bottom: number) => {
  const r = seeded(seed)
  return Array.from({ length: count }, (_, i) => box(Math.floor(r() * 240) * 2, Math.floor(r() * (bottom / 2)) * 2, i % 7 ? 1.5 : 2.5, i % 7 ? 1.5 : 2.5, `star${i % 3}`)).join('')
}
const TWINKLE = '@keyframes twinkle{50%{opacity:.35}}.star0{animation:twinkle 5s ease-in-out infinite}.star1{animation:twinkle 7s ease-in-out -2s infinite}.star2{animation:twinkle 9s ease-in-out -4s infinite}'

function fir(x: number, ground: number, height: number, cls: string, snow = ''): string {
  let out = box(x - 2, ground - 8, 4, 8, 'trunk')
  const steps = Math.floor((height - 8) / 5)
  for (let i = 0; i < steps; i += 1) {
    const w = 6 + (i % 4) * 6 + Math.floor(i / 4) * 8
    out += box(x - w / 2, ground - height + i * 5, w, 5, i % 4 === 0 && snow ? snow : cls)
  }
  return out
}

function nachtschicht(s: SceneSettings): string {
  const r = seeded(11)
  let city = ''
  for (let x = 0; x < 480; x += 28) {
    const h = 50 + Math.floor(r() * 12) * 8
    city += rect(x, 236 - h, 26, h, r() > 0.5 ? '#1f2440' : '#262c4c')
    for (let y = 242 - h; y < 228; y += 10) for (let wx = x + 4; wx < x + 22; wx += 8) {
      const lit = r()
      const warm = r() > 0.5
      if (isMiddle(wx) ? lit > 0.9 : lit > 0.7) city += rect(wx, y, 4, 4, isMiddle(wx) ? '#4a4660' : warm ? '#e8b866' : '#8c7a86')
    }
  }
  const frame = [0, 114, 360, 472].map(x => rect(x, 0, 6, 240, '#3a2a33')).join('') + rect(0, 96, 480, 5, '#3a2a33')
  const lamp =
    `<g class="glow"><path d="M66 204L56 246H122L100 204Z" fill="#f2c17a" opacity=".22"/></g>` +
    rect(70, 194, 28, 5, '#e7a15a') + rect(66, 199, 36, 5, '#e7a15a') + rect(72, 204, 24, 2, '#ffe3a8') + rect(82, 184, 4, 10, '#8a5b48') + rect(58, 184, 28, 3, '#8a5b48') + rect(58, 184, 3, 62, '#8a5b48') + rect(50, 243, 20, 4, '#8a5b48')
  const mug = rect(430, 235, 12, 11, '#ece4d6') + rect(442, 237, 3, 6, '#ece4d6') + `<g class="glow">${rect(433, 226, 2, 6, '#cfc6d6')}${rect(437, 222, 2, 7, '#cfc6d6')}</g>`
  const books = rect(20, 238, 26, 4, '#7c5a86') + rect(22, 234, 22, 4, '#4f7f8a') + rect(19, 242, 28, 4, '#b5644a')
  return rect(0, 0, 480, 300, '#151a33') + rect(0, 130, 480, 110, '#1b2140') + city + falling(60, 5, 'rain', 1, 8) + frame + rect(0, 246, 480, 6, '#7a5044') + rect(0, 252, 480, 48, '#4c322e') + books + lamp + mug + crab(s, 366, 246, 3.1, 'schreiben', 'kaffee')
}
const RAIN = '@keyframes rain{to{transform:translateY(300px)}}[class^=rain]{fill:#8fa3d8;opacity:.35}.rain0{animation:rain 5s linear infinite}.rain1{animation:rain 6.5s linear infinite}.rain2{animation:rain 8s linear infinite}'

function winter(s: SceneSettings): string {
  const r = seeded(23)
  let far = ''
  for (let x = 6; x < 480; x += 24) far += fir(x, 214, 26 + Math.floor(r() * 4) * 5, 'far', 'farsnow')
  const lamps = ['#f2c14e', '#e2574c', '#7cc5d9']
  const lights = [[80, 190], [90, 198], [74, 206], [88, 216], [70, 224], [98, 226], [82, 234], [64, 238], [102, 240]].map(([x, y], i) => `<g class="star${i % 3}">${rect(x as number, y as number, 3, 3, lamps[i % 3] as string)}</g>`).join('')
  const star = art(['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'], 79, 160, 2, { y: '#f7d774' })
  const gifts = rect(50, 240, 14, 12, '#4f7fb5') + rect(56, 240, 3, 12, '#f7e7c0') + rect(104, 238, 14, 14, '#c8372d') + rect(110, 238, 3, 14, '#f7e7c0')
  return rect(0, 0, 480, 300, '#14233b') + rect(0, 90, 480, 90, '#182a45') + rect(400, 34, 24, 24, '#f3ecd2') + rect(396, 38, 32, 16, '#f3ecd2') + stars(30, 4, 110) + far + rect(0, 214, 480, 86, '#48637f') + rect(0, 214, 480, 4, '#a9c0d3') + rect(0, 252, 480, 48, '#55718d') + fir(84, 252, 84, 'near', 'nearsnow') + lights + star + gifts + falling(70, 9, 'snow', 2, 2) + crab(s, 366, 254, 3.1, 'packen', 'warten')
}
const SNOW = TWINKLE + '[class^=star]{fill:#dfe9ff}.trunk{fill:#5a3f35}.far{fill:#23405a}.farsnow{fill:#33506a}.near{fill:#2b7350}.nearsnow{fill:#e9f1f5}@keyframes snow{to{transform:translate(14px,300px)}}[class^=snow]{fill:#fff;opacity:.75}.snow0{animation:snow 22s linear infinite}.snow1{animation:snow 30s linear infinite}.snow2{animation:snow 40s linear infinite}'

const cloud = (x: number, y: number) => box(x, y, 60, 10, 'cloud') + box(x + 12, y - 8, 30, 8, 'cloud')
const DRIFT = '@keyframes drift{to{transform:translateX(480px)}}.drift{animation:drift 180s linear infinite}'

function pixelwelt(s: SceneSettings): string {
  let hills = ''
  for (let x = 0; x < 480; x += 12) {
    const a = 176 - Math.round(Math.sin(x / 62) * 3 + Math.sin(x / 27) * 1.4) * 8
    hills += box(x, a, 12, 300 - a, 'far')
    if ((x / 12) % 5 === 2) hills += box(x, 272, 12, 12, 'stone')
  }
  const ground = box(0, 246, 480, 6, 'grass') + box(0, 252, 480, 48, 'soil')
  const stone = [2, 7, 12, 17, 22, 27, 32, 37].map((n, i) => box(n * 12, 264 + (i % 2) * 14, 12, 12, 'stone')).join('')
  const tree = box(80, 204, 9, 42, 'trunk') + box(60, 168, 50, 28, 'leaf') + box(70, 156, 30, 12, 'leaf') + box(70, 196, 30, 9, 'leaf') + box(66, 176, 6, 6, 'fruit') + box(94, 184, 6, 6, 'fruit') + box(82, 164, 6, 6, 'fruit')
  const flowers = [52, 104, 366, 432].map((x, i) => box(x, 238, 2, 8, 'leaf') + box(x - 2, 234, 6, 5, i % 2 ? 'fruit' : 'cloud')).join('')
  return box(0, 0, 480, 300, 'sky') + stars(34, 7, 140) + box(398, 34, 28, 28, 'orb') + `<g class="drift">${cloud(40, 74)}${cloud(230, 48)}${cloud(390, 88)}${cloud(-440, 74)}${cloud(-250, 48)}${cloud(-90, 88)}</g>` + hills + ground + stone + tree + flowers + crab(s, 366, 247, 3.1, 'bauen', 'schlafen')
}
const PIXEL =
  TWINKLE + DRIFT + '.sky{fill:#a9d8ec}[class^=star]{fill:none}.orb{fill:#ffe08a}.cloud{fill:#f7fbfd}.far{fill:#8cbf9b}.grass{fill:#6fae55}.soil{fill:#a47a52}.stone{fill:#9a948c}.leaf{fill:#4f8f45}.trunk{fill:#7a5638}.fruit{fill:#d9534a}' +
  '@media (prefers-color-scheme:dark){.sky{fill:#161c38}[class^=star]{fill:#dfe6ff}.orb{fill:#e9e6d2}.cloud{fill:#2a3358}.far{fill:#1f3a45}.grass{fill:#2f5f42}.soil{fill:#4a3a35}.stone{fill:#4d4c55}.leaf{fill:#24503a}.trunk{fill:#3f2e28}.fruit{fill:#a8483f}}'

function ruhe(s: SceneSettings): string {
  const wave = (y: number, cls: string, lift: number) => `<path class="${cls}" d="M-60 ${y}C60 ${y - lift} 180 ${y + lift} 300 ${y}S480 ${y - lift} 560 ${y}V320H-60Z"/>`
  return box(0, 0, 480, 300, 'base') + '<circle class="disc" cx="398" cy="92" r="40"/>' + `<g class="sway">${wave(190, 'w1', 22)}</g><g class="sway2">${wave(222, 'w2', 16)}</g>` + wave(256, 'w3', 10) + crab(s, 374, 258, 2.2, 'lesen', 'schlafen')
}
const RUHE =
  '.base{fill:#eef0ea}.disc{fill:#e6d9c3}.w1{fill:#dfe5dc}.w2{fill:#cfd9d0}.w3{fill:#bdcbc3}' +
  '@media (prefers-color-scheme:dark){.base{fill:#171c1b}.disc{fill:#39403a}.w1{fill:#1e2726}.w2{fill:#25312f}.w3{fill:#2e3c39}}' +
  '@keyframes sway{0%,100%{transform:translateX(-14px)}50%{transform:translateX(14px)}}.sway{animation:sway 48s ease-in-out infinite}.sway2{animation:sway 36s ease-in-out -12s infinite}'

function werkstatt(s: SceneSettings): string {
  let grid = ''
  for (let x = 0; x <= 480; x += 10) grid += `<path class="${x % 50 ? 'g' : 'G'}" d="M${x} 0V300"/>`
  for (let y = 0; y <= 300; y += 10) grid += `<path class="${y % 50 ? 'g' : 'G'}" d="M0 ${y}H480"/>`
  const gear = (cx: number, cy: number, r: number, cls: string) =>
    `<g class="ink ${cls}" style="transform-origin:${cx}px ${cy}px"><circle cx="${cx}" cy="${cy}" r="${r}"/><circle cx="${cx}" cy="${cy}" r="${r / 3}"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${cx} ${cy - r}v-6" transform="rotate(${i * 30} ${cx} ${cy})"/>`).join('')}</g>`
  const plan = '<path class="ink" d="M370 254H424M370 250V258M424 250V258M436 206V246M432 206H440M432 246H440M50 246H118M50 242V250M118 242V250M366 44H428V92H366ZM366 60H428M366 76H428M398 60V92"/>' +
    '<text class="lbl" x="386" y="265">20 px</text><text class="lbl" x="440" y="229">16</text><text class="lbl" x="370" y="55">KULISSE 05</text><text class="lbl" x="370" y="71">M 1:3</text><text class="lbl" x="402" y="71">Bl. 1</text><text class="lbl" x="74" y="257">Ø 68</text>'
  return box(0, 0, 480, 300, 'paper') + grid + gear(84, 198, 30, 'turn') + gear(60, 146, 18, 'back') + gear(98, 60, 22, 'turn') + plan + crab(s, 366, 246, 3.1, 'bauen', 'planen')
}
const PLAN =
  '.paper{fill:#e9eef2}.g,.G,.ink{fill:none}.g{stroke:#d3dde5;stroke-width:.4}.G{stroke:#bccbd8;stroke-width:.6}.ink{stroke:#3f6c8f;stroke-width:1}.lbl{fill:#3f6c8f;font:6px monospace}' +
  '@media (prefers-color-scheme:dark){.paper{fill:#12304a}.g{stroke:#183a57}.G{stroke:#204b6e}.ink{stroke:#9cc7e6}.lbl{fill:#9cc7e6}}' +
  '@keyframes turn{to{transform:rotate(360deg)}}.turn{animation:turn 90s linear infinite}.back{animation:turn 58s linear infinite reverse}'

function bergsee(s: SceneSettings): string {
  // Stepped peaks: x of the summit, its height, half its foot.
  const peak = (cx: number, top: number, foot: number, cls: string) => {
    let out = ''
    const rows = Math.floor((190 - top) / 6)
    for (let i = 0; i < rows; i += 1) {
      const half = 4 + Math.round(((foot - 4) * i) / rows / 3) * 3
      const y = top + i * 6
      out += box(cx - half, y, half * 2, 6, i < rows * 0.3 ? 'snowcap' : cls)
      if (i >= rows * 0.3 && i < rows * 0.42) out += box(cx - half + 6, y, half * 0.5, 6, 'snowcap') + box(cx + half * 0.3, y, half * 0.35, 6, 'snowcap')
    }
    return out
  }
  const glints = [[60, 206], [96, 222], [150, 214], [210, 230], [280, 210], [330, 226], [388, 212], [420, 230], [376, 240]].map(([x, y], i) => `<g class="star${i % 3}">${box(x as number, y as number, 22, 2, 'glint')}</g>`).join('')
  const hut = box(378, 172, 34, 20, 'wood') + box(374, 166, 42, 6, 'roof') + box(382, 160, 26, 6, 'roof') + box(384, 178, 6, 6, 'lit') + box(398, 178, 6, 14, 'roof')
  const boat = `<g class="float">${box(374, 224, 40, 5, 'wood')}${box(378, 229, 32, 4, 'roof')}${box(393, 200, 2, 24, 'wood')}${box(396, 202, 14, 5, 'sail')}${box(396, 207, 11, 5, 'sail')}${box(396, 212, 8, 5, 'sail')}</g>`
  return box(0, 0, 480, 300, 'sky') + stars(26, 12, 100) + box(66, 36, 24, 24, 'orb') + `<g class="drift">${cloud(20, 84)}${cloud(300, 60)}${cloud(-460, 84)}${cloud(-180, 60)}</g>` + peak(240, 96, 120, 'farrock') + peak(96, 66, 110, 'rock') + peak(400, 54, 124, 'rock') + box(0, 190, 480, 6, 'grass') + box(0, 196, 480, 60, 'lake') + glints + hut + boat + box(0, 256, 480, 44, 'grass') + box(0, 256, 480, 3, 'shore') + fir(62, 262, 78, 'leaf') + fir(96, 268, 96, 'leaf') + fir(436, 264, 70, 'leaf') + crab(s, 366, 272, 2.6, 'suchen', 'kaffee')
}
const SEE =
  TWINKLE + DRIFT + '.sky{fill:#b9dcee}[class^=star]{fill:none}.orb{fill:#ffe39a}.cloud{fill:#f4f9fc}.farrock{fill:#a9bccb}.rock{fill:#7e93a5}.snowcap{fill:#f6fafc}.lake{fill:#5fa3bd}.glint{fill:#a5d3e0}.grass{fill:#6da35c}.shore{fill:#c9bd95}.leaf{fill:#3c6f4c}.trunk{fill:#6a4c3a}.wood{fill:#8d6446}.roof{fill:#5e4032}.lit{fill:#ffd98a}.sail{fill:#fbf4e4}' +
  '@media (prefers-color-scheme:dark){.sky{fill:#17223d}[class^=star]{fill:#dfe6ff}.orb{fill:#ece6cd}.cloud{fill:#26345a}.farrock{fill:#2a3a5a}.rock{fill:#33466a}.snowcap{fill:#a9b9d3}.lake{fill:#1d3a58}.glint{fill:#3c668c}.grass{fill:#1f3a35}.shore{fill:#3d4a4d}.leaf{fill:#17302f}.trunk{fill:#33272a}.wood{fill:#553d35}.roof{fill:#33262a}.lit{fill:#ffcf70}.sail{fill:#b9b3a8}}' +
  '@keyframes float{50%{transform:translateY(1.5px)}}.float{animation:float 6s ease-in-out infinite}'

function polarlicht(s: SceneSettings): string {
  const r = seeded(41)
  const band = (y: number, tall: number, cls: string, fill: string) => {
    let out = ''
    for (let x = -20; x < 500; x += 10) {
      const top = y + Math.round(Math.sin(x / 48) * 4 + Math.sin(x / 21) * 2) * 4
      const h = tall + Math.round(Math.sin(x / 33) * 4) * 4
      const o = (0.11 + 0.15 * Math.min(1, Math.abs(x - 240) / 190) ** 2).toFixed(3)
      out += rect(x, top, 10, h, fill, ` opacity="${o}"`) + rect(x, top + h * 0.55, 10, h * 0.45, fill, ` opacity="${o}"`)
    }
    return `<g class="${cls}">${out}</g>`
  }
  let woods = ''
  for (let x = 4; x < 480; x += 20) woods += fir(x, 238, 30 + Math.floor(r() * 5) * 5, 'far')
  // With a crab the tent moves to the edge, so that all three fit beside the words.
  const shift = s.crab ? 28 : 0
  const tent = `<g transform="translate(${shift} ${s.crab ? -4 : 0})"><g class="glow"><path d="M384 214L362 252H408Z" fill="#f2a95a"/></g><path d="M384 214L376 252H392Z" fill="#7a4630"/><path d="M383 208H385V214H383Z" fill="#8a7a68"/></g>`
  const [fx, fy] = s.crab ? [404, 264] : [416, 248]
  const fire = rect(fx, fy, 16, 4, '#5a3f35') + `<g class="glow">${art(['..o..', '.oo..', '.oyo.', 'oyyo.', 'oyyyo'], fx + 1, fy - 12, 2.6, { o: '#e5722f', y: '#ffd36a' })}</g>`
  return rect(0, 0, 480, 300, '#0c1730') + stars(70, 17, 190) + band(40, 70, 'veil', '#5fe0a5') + band(66, 52, 'veil2', '#57b8d8') + band(30, 36, 'veil', '#a77be0') + woods + rect(0, 238, 480, 62, '#20334c') + rect(0, 238, 480, 3, '#48637f') + tent + fire + fir(66, 258, 84, 'near', 'nearsnow') + fir(102, 264, 58, 'near', 'nearsnow') + crab(s, 356, 268, 2.5, 'web', 'denken')
}
const POLAR = TWINKLE + '[class^=star]{fill:#e6edff}.trunk{fill:#2a2230}.far{fill:#12223a}.near{fill:#1b3b3d}.nearsnow{fill:#8fb0b8}@keyframes veil{0%,100%{transform:translateX(-10px);opacity:.75}50%{transform:translateX(10px);opacity:1}}.veil{animation:veil 26s ease-in-out infinite}.veil2{animation:veil 34s ease-in-out -11s infinite}'

function weltall(s: SceneSettings): string {
  const disc = (cx: number, cy: number, n: number, size: number, ink: (y: number, x: number) => string) => {
    let out = ''
    for (let y = -n; y <= n; y += 1) {
      const half = Math.floor(Math.sqrt(n * n + n * 0.8 - y * y))
      if (half < 0) continue
      const split = Math.floor(half * 0.35)
      out += rect(cx - half * size, cy + y * size, (half + split) * size, size, ink(y, 0)) + rect(cx + split * size, cy + y * size, (half - split + 1) * size, size, ink(y, 1))
    }
    return out
  }
  const bands = ['#d99a62', '#c98350', '#e3b27c', '#b8704a']
  const dark = ['#a9704a', '#97603c', '#b48659', '#865036']
  const planet = disc(398, 90, 9, 3.4, (y, x) => (x ? dark : bands)[Math.abs(y + 9) % 4] as string) + rect(346, 92, 24, 3.4, '#e6d3a8') + rect(426, 86, 26, 3.4, '#cbb485') + rect(356, 96, 84, 3.4, '#e6d3a8') + rect(372, 99.4, 40, 3.4, '#cbb485')
  const moon = disc(82, 212, 11, 3.4, (_, x) => (x ? '#7c8296' : '#a3a9ba')) + rect(62, 202, 10, 7, '#8a90a3') + rect(84, 220, 14, 7, '#6d7387') + rect(74, 190, 7, 5, '#8a90a3')
  const rocket = `<g class="fly">${art(['...r...', '..rrr..', '..www..', '..wbw..', '..wbw..', '..www..', '.rwwwr.', 'rrwwwrr', 'r.kkk.r'], 60, 74, 3, { r: '#d9534a', w: '#eef1f6', b: '#5fb3d6', k: '#565d70' })}<g class="glow">${art(['.yyy.', '.yoy.', '..o..'], 63, 101, 3, { y: '#ffd36a', o: '#e5722f' })}</g></g>`
  const ground = Array.from({ length: 48 }, (_, i) => rect(i * 10, 262 - Math.round(Math.sin(i / 3.2) * 2) * 3, 10, 50, '#3a3f58')).join('') + rect(376, 270, 22, 5, '#2c3047') + rect(424, 276, 16, 4, '#2c3047') + rect(120, 276, 30, 5, '#2c3047')
  const flag = rect(424, 224, 2, 38, '#c9cede') + rect(426, 225, 18, 12, '#d9534a') + rect(433, 227, 4, 8, '#fff') + rect(431, 229, 8, 4, '#fff')
  return rect(0, 0, 480, 300, '#0e1024') + rect(0, 60, 480, 70, '#12142b') + stars(110, 31, 250) + planet + moon + rocket + ground + flag + crab(s, 362, 265, 3.1, 'web', 'schlafen')
}
const WELTALL = TWINKLE + '[class^=star]{fill:#e8ebff}@keyframes fly{0%,100%{transform:translate(0,0)}50%{transform:translate(4px,-8px)}}.fly{animation:fly 14s ease-in-out infinite}'

function unterwasser(s: SceneSettings): string {
  const kelp = (x: number, h: number, cls: string, lean: string) => `<g class="${lean}">${Array.from({ length: Math.floor(h / 7) }, (_, i) => box(x + (Math.floor(i / 2) % 2) * 4, 262 - (i + 1) * 7, 6, 7, cls) + (i % 3 === 1 ? box(x + (i % 2 ? -5 : 9), 262 - (i + 1) * 7, 6, 4, cls) : '')).join('')}</g>`
  const fish = (x: number, y: number, a: string, b: string, cls: string) => `<g class="${cls}">${art(['..aaaa...', 't.aawaaa.', 'ttaaakaaa', 'ttbbaaaa.', 't.bbbb...'], x, y, 2.6, { a, b, t: b, w: '#fff', k: '#17120f' })}</g>`
  const rays = [[40, 26], [92, 14], [372, 30], [424, 16]].map(([x, w], i) => `<path class="ray${i % 2}" d="M${x} 0h${w}l-34 262h-${(w as number) + 14}z"/>`).join('')
  const chest = art(['.nnnnnnnn.', 'nnnnnnnnnn', 'yyyyyyyyyy', 'nnnnyynnnn', 'nnnnyynnnn', 'nnnnnnnnnn'], 380, 242, 3.4, { n: '#8a5a3c', y: '#e8bd52' })
  const coral = art(['c..c..c', 'c.cc..c', 'cc.c.cc', '.c.ccc.', '.cccc..', '..cc...', '..cc...'], 92, 238, 3.4, { c: '#e07a86' }) + art(['.o.o.', 'ooooo', '.ooo.', '..o..'], 420, 248, 3.4, { o: '#e79a55' })
  return rect(0, 0, 480, 300, '#0f3a55') + rect(0, 0, 480, 80, '#14506f') + rect(0, 80, 480, 80, '#114561') + rays + falling(34, 3, 'air', 3, 3) + fish(66, 96, '#f0a04b', '#d97a32', 'swim') + fish(384, 150, '#8bd0c8', '#54a59f', 'swim2') + fish(394, 58, '#e7c65a', '#c69a35', 'swim') + fish(74, 168, '#e07a9a', '#b8557a', 'swim2') + rect(0, 262, 480, 38, '#c7a873') + rect(0, 262, 480, 4, '#dcc18e') + kelp(56, 130, 'kelp', 'sway') + kelp(74, 88, 'kelp2', 'sway2') + kelp(434, 112, 'kelp', 'sway2') + coral + (s.crab ? '' : chest) + crab(s, 370, 264, 2.5, 'packen', 'schlafen')
}
const WASSER = '.kelp{fill:#3f8a5c}.kelp2{fill:#2f6f55}[class^=ray]{fill:#bfe9f2;opacity:.07}[class^=air]{fill:#bfe6ef;opacity:.5}@keyframes air{from{transform:translateY(300px)}to{transform:translateY(0)}}.air0{animation:air 26s linear infinite}.air1{animation:air 34s linear infinite}.air2{animation:air 44s linear infinite}@keyframes swim{0%,100%{transform:translateX(-10px)}50%{transform:translateX(12px)}}.swim{animation:swim 18s ease-in-out infinite}.swim2{animation:swim 24s ease-in-out -9s infinite}@keyframes sway{0%,100%{transform:translateX(-2px)}50%{transform:translateX(3px)}}.sway{animation:sway 9s ease-in-out infinite}.sway2{animation:sway 11s ease-in-out -4s infinite}'

function herbstwald(s: SceneSettings): string {
  const r = seeded(57)
  let back = ''
  for (let x = 0; x < 480; x += 26) back += box(x + 4, 70, 7, 180, 'backtrunk') + box(x - 8, 40 + Math.floor(r() * 5) * 8, 30, 48, `back${Math.floor(r() * 2)}`)
  const tree = (x: number, w: number, crown: string) => box(x, 110, w, 142, 'trunk') + box(x + w - 4, 110, 4, 142, 'bark') + box(x - 6, 246, w + 12, 6, 'trunk') + box(x - 34, 60, w + 68, 46, crown) + box(x - 22, 40, w + 44, 20, crown) + box(x - 24, 106, w + 48, 14, crown) + box(x - 26, 70, 16, 10, 'shine') + box(x + w + 4, 88, 18, 10, 'shine')
  const shroom = (x: number, y: number) => box(x + 4, y + 6, 5, 8, 'stem') + box(x, y, 13, 6, 'cap') + box(x + 3, y + 1, 2, 2, 'stem') + box(x + 8, y + 2, 2, 2, 'stem')
  const fox = art(['k...k.......', 'ooooo.......', 'okoko......w', 'wwoww....oow', '.wkwoooooooo', '...ooooooo..', '...ooooooo..', '...o.o.o.o..', '...k.k.k.k..'], 374, 222, 3.2, { o: '#d9742f', w: '#f5ead8', k: '#2c2320' })
  return box(0, 0, 480, 300, 'sky') + back + box(0, 250, 480, 50, 'floor') + box(0, 250, 480, 4, 'litter') + tree(74, 18, 'crown0') + tree(440, 20, 'crown1') + shroom(50, 246) + shroom(108, 250) + shroom(424, 248) + falling(44, 13, 'leaf', 4, 3) + [30, 58, 130, 176, 250, 310, 350, 404, 452].map((x, i) => box(x, 262 + (i % 3) * 9, 6, 3, `leaf${i % 3} rest`)).join('') + (s.crab ? '' : fox) + crab(s, 366, 252, 2.6, 'lesen', 'kaffee')
}
const HERBST =
  '.sky{fill:#f1e2c6}.backtrunk{fill:#cbb393}.back0{fill:#e6c48c}.back1{fill:#e2b487}.trunk{fill:#76523c}.bark{fill:#5f4130}.crown0{fill:#d98a3a}.crown1{fill:#c45f3a}.shine{fill:#eab45c}.floor{fill:#a9804f}.litter{fill:#c79a58}.stem{fill:#f6ecd9}.cap{fill:#c8433a}.leaf0{fill:#d9792f}.leaf1{fill:#c2493a}.leaf2{fill:#dba63a}' +
  '@media (prefers-color-scheme:dark){.sky{fill:#241c22}.backtrunk{fill:#31262b}.back0{fill:#3f2d2a}.back1{fill:#3a2729}.trunk{fill:#4a342d}.bark{fill:#392824}.crown0{fill:#8a5228}.crown1{fill:#7c3b2a}.shine{fill:#a87034}.floor{fill:#3a2b27}.litter{fill:#5a4230}.stem{fill:#b9ab98}.cap{fill:#963830}.leaf0{fill:#b0642c}.leaf1{fill:#94402f}.leaf2{fill:#a9812f}}' +
  '@keyframes leaf{to{transform:translate(-40px,300px)}}.leaf0{animation:leaf 24s linear infinite}.leaf1{animation:leaf 32s linear infinite}.leaf2{animation:leaf 40s linear infinite}.rest{animation:none}'

// A picture of one's own, redrawn by picture.ts. Until it is there, a calm ground.
function eigenes(s: SceneSettings): string {
  const photo = s.photo ? (s.isSoft ? `<g filter="url(#soft)" transform="translate(-9.6 -6) scale(1.04)">${s.photo}</g>` : s.photo) : rect(0, 200, 480, 100, '#262b3a')
  return rect(0, 0, 480, 300, '#1c202c') + (s.isSoft && s.photo ? '<filter id="soft" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="1.5" edgeMode="duplicate"/></filter>' : '') + photo + crab(s, 366, 270, 2.8, 'schreiben', 'kaffee')
}

const DRAW: Record<LookId, { art: (s: SceneSettings) => string; css: string }> = {
  nachtschicht: { art: nachtschicht, css: RAIN }, winter: { art: winter, css: SNOW }, pixelwelt: { art: pixelwelt, css: PIXEL }, ruhe: { art: ruhe, css: RUHE }, werkstatt: { art: werkstatt, css: PLAN },
  bergsee: { art: bergsee, css: SEE }, polarlicht: { art: polarlicht, css: POLAR }, weltall: { art: weltall, css: WELTALL }, unterwasser: { art: unterwasser, css: WASSER }, herbstwald: { art: herbstwald, css: HERBST },
  eigenes: { art: eigenes, css: '' },
}

export function scene(s: SceneSettings): string {
  const { art: draw, css } = DRAW[s.look]
  const glow = '@keyframes glow{50%{opacity:.6}}.glow{animation:glow 5s ease-in-out infinite}'
  const crisp = s.look === 'ruhe' || s.look === 'werkstatt' ? '' : ' shape-rendering="crispEdges"'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice"${crisp}><style>${glow}${css}${s.motion ? '' : '*{animation:none!important}'}</style>${draw(s)}</svg>`
}

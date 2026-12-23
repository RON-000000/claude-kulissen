// Redraws a photo as pixel art: a backdrop may hold vector shapes alone, so every color becomes one path of short lines.

/** A picture as rows of red, green and blue, from the top. */
export type Raster = { width: number; height: number; rgb: Uint8Array }
/** What is kept of a photo: the full drawing, a light one for the preview, a tiny one for the list. */
export type Drawing = { big: string; small: string; thumb: string; mean: string; isDark: boolean }

/** The calm ground for the clear parts: the mean of what is drawn, moved off it so that a logo of one color stands out. */
function groundOf(sums: number[], weight: number): number[] {
  const mean = sums.map(c => c / weight)
  const [r, g, b] = mean as [number, number, number]
  const away = 0.299 * r + 0.587 * g + 0.114 * b < 128 ? 255 : 0
  return mean.map(c => c * 0.65 + away * 0.35)
}

/** Reads an uncompressed bitmap of 24 or 32 bits, as macOS writes it. Clear parts take a calm ground. */
export function readBitmap(b: Uint8Array): Raster | undefined {
  if (b.length < 54 || b[0] !== 0x42 || b[1] !== 0x4d) return undefined
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const start = v.getUint32(10, true)
  const width = v.getInt32(18, true)
  const tall = v.getInt32(22, true)
  const bytes = v.getUint16(28, true) / 8
  const height = Math.abs(tall)
  const row = Math.ceil((width * bytes) / 4) * 4
  if (width < 1 || height < 1 || width > 4096 || height > 4096 || (bytes !== 3 && bytes !== 4) || start + row * height > b.length) return undefined
  const rgb = new Uint8Array(width * height * 3)
  const alpha = bytes === 4 ? new Uint8Array(width * height) : undefined
  const sums = [0, 0, 0]
  let weight = 0
  for (let y = 0, o = 0; y < height; y += 1) {
    let i = start + (tall < 0 ? y : height - 1 - y) * row
    for (let x = 0; x < width; x += 1, i += bytes, o += 3) {
      rgb[o] = b[i + 2] as number
      rgb[o + 1] = b[i + 1] as number
      rgb[o + 2] = b[i] as number
      if (!alpha) continue
      const a = b[i + 3] as number
      alpha[o / 3] = a
      weight += a
      for (let c = 0; c < 3; c += 1) sums[c] = (sums[c] as number) + (rgb[o + c] as number) * a
    }
  }
  // All at 0 means that the fourth byte holds no alpha.
  if (alpha && weight > 0 && weight < width * height * 255) {
    const ground = groundOf(sums, weight)
    for (let o = 0; o < rgb.length; o += 1) {
      const a = (alpha[Math.floor(o / 3)] as number) / 255
      rgb[o] = Math.round((rgb[o] as number) * a + (ground[o % 3] as number) * (1 - a))
    }
  }
  return { width, height, rgb }
}

/** The middle of a picture in the scene's shape, 16 by 10, averaged down to `width`. */
export function fit(p: Raster, width: number): Raster {
  const height = Math.round(width * 0.625)
  const scale = Math.min(p.width / width, p.height / height)
  const left = (p.width - width * scale) / 2
  const top = (p.height - height * scale) / 2
  const rgb = new Uint8Array(width * height * 3)
  for (let y = 0, o = 0; y < height; y += 1) {
    const y0 = Math.floor(top + y * scale)
    const y1 = Math.min(p.height, Math.max(y0 + 1, Math.floor(top + (y + 1) * scale)))
    for (let x = 0; x < width; x += 1, o += 3) {
      const x0 = Math.floor(left + x * scale)
      const x1 = Math.min(p.width, Math.max(x0 + 1, Math.floor(left + (x + 1) * scale)))
      let r = 0, g = 0, b = 0, n = 0
      for (let yy = y0; yy < y1; yy += 1) for (let i = (yy * p.width + x0) * 3, end = (yy * p.width + x1) * 3; i < end; i += 3) {
        r += p.rgb[i] as number
        g += p.rgb[i + 1] as number
        b += p.rgb[i + 2] as number
        n += 1
      }
      rgb[o] = r / n
      rgb[o + 1] = g / n
      rgb[o + 2] = b / n
    }
  }
  return { width, height, rgb }
}

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map(c => Math.round(c).toString(16).padStart(2, '0')).join('')}`
const binOf = (r: number, g: number, b: number) => ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)

type Bin = { id: number; n: number; c: [number, number, number] }

/** The colors that stand for the picture best (median cut), and which one each of the 32768 coarse colors takes. */
function palette(p: Raster, count: number): { colors: [number, number, number][]; of: Uint8Array } {
  const sums = new Float64Array(32768 * 4)
  for (let i = 0; i < p.rgb.length; i += 3) {
    const r = p.rgb[i] as number, g = p.rgb[i + 1] as number, b = p.rgb[i + 2] as number
    const k = binOf(r, g, b) * 4
    sums[k] = (sums[k] as number) + 1
    sums[k + 1] = (sums[k + 1] as number) + r
    sums[k + 2] = (sums[k + 2] as number) + g
    sums[k + 3] = (sums[k + 3] as number) + b
  }
  const all: Bin[] = []
  for (let id = 0; id < 32768; id += 1) {
    const n = sums[id * 4] as number
    if (n) all.push({ id, n, c: [(sums[id * 4 + 1] as number) / n, (sums[id * 4 + 2] as number) / n, (sums[id * 4 + 3] as number) / n] })
  }
  const measure = (bins: Bin[]) => {
    const spans = [0, 1, 2].map(a => {
      let lo = 255, hi = 0
      for (const b of bins) {
        lo = Math.min(lo, b.c[a] as number)
        hi = Math.max(hi, b.c[a] as number)
      }
      return hi - lo
    })
    const axis = spans.indexOf(Math.max(...spans))
    const n = bins.reduce((t, b) => t + b.n, 0)
    return { bins, axis, n, weight: bins.length > 1 ? (spans[axis] as number) * Math.sqrt(n) : 0 }
  }
  const boxes = [measure(all)]
  while (boxes.length < count) {
    let at = 0
    boxes.forEach((b, i) => { if (b.weight > (boxes[at]?.weight ?? 0)) at = i })
    const box = boxes[at]
    if (!box || box.weight === 0) break
    const sorted = [...box.bins].sort((a, b) => (a.c[box.axis] as number) - (b.c[box.axis] as number))
    let seen = 0
    let cut = 1
    for (let i = 0; i < sorted.length - 1; i += 1) {
      seen += (sorted[i] as Bin).n
      cut = i + 1
      if (seen >= box.n / 2) break
    }
    boxes.splice(at, 1, measure(sorted.slice(0, cut)), measure(sorted.slice(cut)))
  }
  const of = new Uint8Array(32768)
  const colors = boxes.map((box, i): [number, number, number] => {
    const t = [0, 0, 0]
    for (const b of box.bins) {
      of[b.id] = i
      for (let a = 0; a < 3; a += 1) t[a] = (t[a] as number) + (b.c[a] as number) * b.n
    }
    return [(t[0] as number) / box.n, (t[1] as number) / box.n, (t[2] as number) / box.n]
  })
  return { colors, of }
}

/** One path a color. A pixel keeps its left neighbor's color while that is within `slack` of its own, for longer lines. */
function trace(p: Raster, { colors, of }: ReturnType<typeof palette>, slack: number, mean: string): string {
  const paths = colors.map(() => ({ d: '', x: 0, y: 0 }))
  for (let y = 0, i = 0; y < p.height; y += 1) {
    let held = -1
    let from = 0
    const close = (x: number) => {
      const path = paths[held]
      if (!path) return
      const dx = from - path.x
      const dy = y - path.y
      path.d += path.d ? `m${dx}${dy < 0 ? '' : ' '}${dy}h${x - from}` : `M${from} ${y}.5h${x - from}`
      path.x = x
      path.y = y
    }
    for (let x = 0; x < p.width; x += 1, i += 3) {
      const r = p.rgb[i] as number, g = p.rgb[i + 1] as number, b = p.rgb[i + 2] as number
      const c = colors[held]
      if (c && (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2 < slack * slack) continue
      const next = of[binOf(r, g, b)] as number
      if (next === held) continue
      close(x)
      held = next
      from = x
    }
    close(p.width)
  }
  const lines = paths.map((path, i) => (path.d ? `<path stroke="${hex(...(colors[i] as [number, number, number]))}" d="${path.d}"/>` : '')).join('')
  return `<svg x="0" y="0" width="480" height="300" viewBox="0 0 ${p.width} ${p.height}"><rect width="${p.width}" height="${p.height}" fill="${mean}"/><g fill="none" stroke-width="1.04">${lines}</g></svg>`
}

/** The finest drawing that stays within `room` characters. */
function draw(p: Raster, room: number, widths: number[], mean: string): string {
  let last = ''
  for (const width of widths) {
    const small = fit(p, width)
    const inks = palette(small, width > 100 ? 48 : 24)
    for (const slack of [9, 17, 28]) {
      last = trace(small, inks, slack, mean)
      if (last.length <= room) return last
    }
  }
  return last
}

export function drawing(p: Raster): Drawing {
  const tiny = fit(p, 32)
  const t = [0, 0, 0]
  for (let i = 0; i < tiny.rgb.length; i += 1) t[i % 3] = (t[i % 3] as number) + (tiny.rgb[i] as number)
  const [r, g, b] = t.map(c => c / (tiny.width * tiny.height)) as [number, number, number]
  const mean = hex(r, g, b)
  return {
    big: draw(p, 88_000, [240, 192, 160, 128, 96, 64, 48], mean), small: draw(p, 26_000, [144, 112, 80, 64, 48, 32], mean), thumb: draw(p, 4000, [48, 32, 16], mean),
    mean, isDark: 0.299 * r + 0.587 * g + 0.114 * b < 140,
  }
}

/** How bright a color is to the eye, from 0 to 1, as WCAG counts contrast. */
export function luminance(color: string): number {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The darkest and the brightest color behind the words, less the outer 5 % each, read off a drawing of `trace`. */
export function extremes(svg: string): [string, string] | undefined {
  const width = Number(/viewBox="0 0 (\d+) /.exec(svg)?.[1] ?? 0)
  // The words' column, as preview.ts has it.
  const left = width * 0.25
  const right = width * 0.76
  const parts: { color: string; n: number }[] = []
  let all = 0
  for (const [, color = '', d = ''] of svg.matchAll(/<path stroke="(#[0-9a-f]{6})" d="([^"]*)"/g)) {
    let x = 0
    let n = 0
    for (const [, first, by, run] of d.matchAll(/M(\d+) \d+\.5|m(-?\d+) ?-?\d+|h(\d+)/g)) {
      if (first !== undefined) x = Number(first)
      else if (by !== undefined) x += Number(by)
      else {
        const end = x + Number(run)
        n += Math.max(0, Math.min(end, right) - Math.max(x, left))
        x = end
      }
    }
    parts.push({ color, n })
    all += n
  }
  if (all === 0) return undefined
  const at = (sorted: typeof parts) => {
    let seen = 0
    return (sorted.find(p => (seen += p.n) > all * 0.05) ?? sorted[0])?.color as string
  }
  parts.sort((a, b) => luminance(a.color) - luminance(b.color))
  return [at(parts), at([...parts].reverse())]
}

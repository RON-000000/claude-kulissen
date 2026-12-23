import { expect, test } from 'claude-code/testing'

import { lookColors, LOOKS } from '../hooks/looks'
import { pathFrom } from '../hooks/album'
import { drawing, readBitmap } from '../hooks/picture'
import type { Raster } from '../hooks/picture'
import { hasCrab, outfitOf, pictureOf, restore, START } from '../hooks/register'
import { preview } from '../hooks/preview'
import { scene } from '../hooks/scenes'
import type { LookId } from '../hooks/scenes'

const LOOK_IDS = Object.keys(LOOKS) as LookId[]
const PANE = {
  plugin: 'kulissen', component: 'Pane', requestId: 'kulissen', surface: 'desktop',
  props: { title: 'Kulissen', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

test('Desktop paints every look in every accent', () => {
  for (const look of LOOK_IDS) {
    for (const accent of ['kulisse', 'terrakotta', 'blau', 'gruen', 'violett', 'rosa'] as const) {
      expect(lookColors(look, accent).problems.filter(p => p.startsWith("Desktop won't paint"))).toEqual([])
    }
  }
})

test('every scene stays under the length the app can draw still', () => {
  for (const look of LOOK_IDS) {
    const svg = scene({ look, crab: { tone: 'honig', hat: 'zauberer', face: 'schal', sky: 'keiner' }, motion: true, isBusy: false })
    expect(svg.length < 55000).toBe(true)
  }
})

test('unknown stored values fall back to the default', () => {
  const s = restore({ look: 'weg', hat: 'krone', motion: false })
  expect(s.look).toBe('nachtschicht')
  expect(s.hat).toBe('krone')
  expect(s.motion).toBe(false)
})

test('a pick in the pane sets the scene and saves it with its preset', async ($, on) => {
  const scenes: unknown[] = []
  const saved: unknown[] = []
  on('theme.set', (_, e) => {
    scenes.push(e.backdrop && 'scene' in e.backdrop ? e.backdrop.scene : undefined)
    return { value: { isDrawn: false, reason: 'test' } }
  })
  on('store.set', (_, e) => {
    saved.push(e.value)
    return { value: undefined }
  })
  const ui = await $.ui.mount(PANE)
  await ui.select({ key: 'look', value: 'winter' })
  await ui.unmount()
  expect(scenes).toEqual(['winter'])
  expect(restore(saved[0]).look).toBe('winter')
  expect(hasCrab(restore(saved[0]))).toBe(true)
})

test('the backdrop draws an Svg on desktop', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  const at = { plugin: 'kulissen', component: 'Backdrop', requestId: 'b', props: { scene: 'winter', plugin: 'kulissen', glass: false } } as const
  const desk = await $.ui.mount({ ...at, surface: 'desktop' })
  expect((await desk.find({ type: 'Svg' }))?.type).toBe('Svg')
  await desk.unmount()
})

test('settings of the first version keep the scene and get the light veil', () => {
  const s = restore({ look: 'winter', crab: 'klotz', hat: 'samichlaus', color: 'terrakotta', accent: 'blau', glass: 'mittel', motion: true })
  expect(s.look).toBe('winter')
  expect(s.accent).toBe('blau')
  expect(s.glass).toBe('leicht')
  expect(s.crab).toBe('szene')
  expect(hasCrab(s)).toBe(true)
})

test('a scene with no crab has none, and the day dresses the other', () => {
  expect(outfitOf({ ...START, crabs: { nachtschicht: false } }, 0)).toBe(undefined)
  expect(outfitOf({ ...START, crab: 'fest', hat: 'krone', color: 'moos' }, 0)).toEqual({ tone: 'moos', hat: 'krone', face: 'keins', sky: 'keiner' })
  expect(outfitOf(START, Date.parse('2026-12-24T18:00Z'))?.sky).toBe('keiner')
})

test('the pane shows the finished picture and leafs through the scenes', async ($, on) => {
  const scenes: unknown[] = []
  on('theme.set', (_, e) => {
    scenes.push(e.backdrop && 'scene' in e.backdrop ? e.backdrop.scene : undefined)
    return { value: { isDrawn: false, reason: 'test' } }
  })
  on('store.set', () => ({ value: undefined }))
  const ui = await $.ui.mount(PANE)
  expect((await ui.find({ type: 'Svg' }))?.props.alt).toBe('Vorschau der Kulisse Nachtschicht')
  await ui.press({ key: 'weiter' })
  expect((await ui.find({ type: 'Svg' }))?.props.alt).toBe('Vorschau der Kulisse Winter')
  await ui.press({ key: 'zurueck' })
  await ui.press({ key: 'zurueck' })
  expect(scenes).toEqual(['winter', 'nachtschicht', 'ruhe'])
  await ui.unmount()
})

test('every preview stays under the length the app can draw', () => {
  for (const look of LOOK_IDS) for (const glass of ['offen', 'dicht']) {
    const svg = preview({ ...START, look, glass }, { look, motion: true, isBusy: true, crab: { tone: 'honig', hat: 'zauberer', face: 'schal', sky: 'keiner' } })
    expect(svg.length < 110000).toBe(true)
  }
})

test('a pasted code dresses the crab, a kept one stays through a new scene', async ($, on) => {
  const saved: unknown[] = []
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'test' } }))
  on('ui.toast', () => ({ value: undefined }))
  on('store.set', (_, e) => {
    saved.push(e.value)
    return { value: undefined }
  })
  const code = 'krabbe:pokal.geweih.rotnase.schnee.3aa0ff'
  const ui = await $.ui.mount(PANE)
  await ui.input({ key: 'code', text: 'Unsinn', kind: 'submit' })
  expect(saved.length).toBe(0)
  await ui.input({ key: 'code', text: ` ${code} `, kind: 'submit' })
  await ui.press({ key: 'merken' })
  await ui.press({ key: 'weiter' })
  const s = restore(saved[saved.length - 1])
  expect(s.favorites).toEqual([code])
  expect([s.look, s.crab, s.pose, s.hat, s.face, s.sky, s.color]).toEqual(['winter', 'fest', 'pokal', 'geweih', 'rotnase', 'schnee', '#3aa0ff'])
  expect(String((await ui.find({ type: 'Svg' }))?.props.source).includes('#3aa0ff')).toBe(true)
  await ui.input({ key: 'hex', text: 'FF8800', kind: 'submit' })
  expect(restore(saved[saved.length - 1]).color).toBe('#ff8800')
  await ui.unmount()
})

test('the shared favorite stands in unless the scene has a crab of its own', () => {
  const code = 'krabbe:pokal.geweih.rotnase.schnee.3aa0ff'
  expect(outfitOf(START, 0, code)?.hat).toBe('geweih')
  expect(outfitOf({ ...START, crab: 'fest', hat: 'krone' }, 0, code)?.hat).toBe('krone')
  expect(outfitOf({ ...START, crabs: { nachtschicht: false } }, 0, code)).toBe(undefined)
  expect(outfitOf(START, 0, '', 'florian')?.hat).toBe('feuerwehr')
})

test('what 0.3 stored keeps its look', () => {
  const bare = restore({ look: 'weltall', crab: 'keine', favorites: [] })
  expect([bare.crab, hasCrab(bare), hasCrab(bare, 'winter')]).toEqual(['szene', false, true])
  const dressed = restore({ look: 'winter', crab: 'fest', hat: 'krone' })
  expect([dressed.crab, hasCrab(dressed), hasCrab(dressed, 'weltall')]).toEqual(['fest', true, true])
  expect(hasCrab(restore({ look: 'weltall', crab: 'auto' }))).toBe(true)
  expect(hasCrab(restore({ look: 'aus', crab: 'keine' }))).toBe(false)
})

test('each scene remembers its crab, and brings its costume', () => {
  const s = { ...START, look: 'weltall', crabs: { weltall: true, winter: false } }
  expect(hasCrab({ ...s, look: 'winter' })).toBe(false)
  const suit = pictureOf(s, 0, false, 'krabbe:pokal.geweih.rotnase.schnee.3aa0ff')
  expect(suit.gear).toBe('raumanzug')
  expect(suit.crab).toEqual({ tone: '#3aa0ff', hat: 'keiner', face: 'keins', sky: 'keiner' })
  expect(scene(suit).includes('#bfe6f5')).toBe(true)
  // One's own clothes are worn as they are.
  expect(pictureOf({ ...s, crab: 'fest', hat: 'krone' }, 0, false).gear).toBe(undefined)
  expect(outfitOf({ ...s, look: 'polarlicht', crabs: { polarlicht: true } }, 0)?.hat).toBe('pudelmuetze')
})

/** A lively picture: worse for the drawing than any photo with calm areas. */
function noisy(width: number, height: number, light = 0): Raster {
  const rgb = new Uint8Array(width * height * 3)
  let n = 7
  for (let i = 0; i < rgb.length; i += 1) {
    n = (n * 16807) % 2147483647
    rgb[i] = Math.min(255, light + (n % 160) + ((i / 3) % width) / 8)
  }
  return { width, height, rgb }
}

test('any picture is redrawn within the room there is', () => {
  for (const p of [noisy(480, 360), noisy(270, 480), noisy(12, 9), noisy(480, 40)]) {
    const d = drawing(p)
    const crab = { tone: 'honig', hat: 'zauberer', face: 'schal', sky: 'schnee' } as const
    expect(scene({ look: 'eigenes', photo: d.big, isSoft: true, crab, motion: true, isBusy: true }).length < 110_000).toBe(true)
    expect(preview({ ...START, look: 'eigenes', glass: 'dicht' }, { look: 'eigenes', photo: d.small, crab, motion: true, isBusy: true }).length < 110_000).toBe(true)
    expect(d.thumb.length < 6000).toBe(true)
    // What a backdrop refuses.
    expect(/<image|data:|NaN|undefined/.test(d.big)).toBe(false)
  }
})

test('words stay readable over the tint of any picture', () => {
  for (const mean of ['#000000', '#8c0000', '#003c8c', '#0a7a1e', '#8c7a00', '#6e6e6e', '#8c8c8c', '#ffffff', '#ffe08a', '#9fd8ff', '#ffb0c8']) {
    for (const isDark of [true, false]) {
      for (const accent of ['kulisse', 'terrakotta', 'blau', 'gruen', 'violett', 'rosa']) {
        expect(lookColors('eigenes', accent, { id: 'a', name: 'a', mean, isDark, thumb: '' }).problems.filter(p => p.startsWith("Desktop won't paint"))).toEqual([])
      }
    }
  }
})

test('a bitmap is read from either end, anything else refused', () => {
  const bmp = (tall: number) => {
    const b = new Uint8Array(54 + 16)
    const v = new DataView(b.buffer)
    b[0] = 0x42
    b[1] = 0x4d
    v.setUint32(10, 54, true)
    v.setInt32(18, 1, true)
    v.setInt32(22, tall, true)
    v.setUint16(28, 24, true)
    b.set([3, 2, 1, 0, 6, 5, 4, 0], 54)
    return b
  }
  expect([...(readBitmap(bmp(-2))?.rgb ?? [])]).toEqual([1, 2, 3, 4, 5, 6])
  expect([...(readBitmap(bmp(2))?.rgb ?? [])]).toEqual([4, 5, 6, 1, 2, 3])
  expect(readBitmap(bmp(900))).toBe(undefined)
  expect(readBitmap(new Uint8Array(80))).toBe(undefined)
})

test('a path is taken as people paste it', () => {
  expect(pathFrom(' "~/Bilder/See 1.jpg" ', '/home')).toBe('/home/Bilder/See 1.jpg')
  expect(pathFrom('/a/See\\ 1.jpg', '/home')).toBe('/a/See 1.jpg')
  expect(pathFrom('file:///a/See%201.jpg', '/home')).toBe('/a/See 1.jpg')
})

/** A store that keeps, and the scenes set. */
function keep(on: any, first: Record<string, unknown> = {}) {
  const store: Record<string, any> = { ...first }
  const scenes: unknown[] = []
  on('store.get', (_: unknown, e: any) => ({ value: store[e.key] }))
  on('store.set', (_: unknown, e: any) => { store[e.key] = e.value; return { value: undefined } })
  on('ui.toast', () => ({ value: undefined }))
  on('theme.set', (_: unknown, e: any) => { scenes.push(e.backdrop?.scene); return { value: { isDrawn: false, reason: 'test' } } })
  return { store, scenes }
}

test('a chat goes its own way, comes back, or becomes the default', async ($, on) => {
  const { store, scenes } = keep(on, { settings: { ...START, look: 'winter' } })
  const ui = await $.ui.mount(PANE)
  await ui.select({ key: 'look', value: 'bergsee' })
  expect(store.settings.look).toBe('bergsee')
  await ui.press({ key: 'nur-chat' })
  await ui.select({ key: 'look', value: 'weltall' })
  expect(store.settings.look).toBe('bergsee')
  await ui.press({ key: 'krabbe' })
  expect((await ui.find({ key: 'krabbe' }))?.text).toBe('Ohne Krabbe')
  expect(store.settings.crabs).toEqual({})
  await ui.press({ key: 'zum-standard' })
  expect(scenes[scenes.length - 1]).toBe('bergsee')
  await ui.press({ key: 'nur-chat' })
  await ui.select({ key: 'look', value: 'ruhe' })
  await ui.press({ key: 'als-standard' })
  expect(store.settings.look).toBe('ruhe')
  expect(await ui.find({ key: 'nur-chat' })).toBeDefined()
  await ui.unmount()
})

test('the backdrop itself draws a picture of one\'s own, sharp and soft, and the suit', async ($, on) => {
  const d = drawing(noisy(480, 300))
  const picture = { id: 'abc', name: 'See', mean: d.mean, isDark: d.isDark, thumb: d.thumb }
  keep(on, { settings: START, bilder: [picture], 'bild:abc': { big: d.big, small: d.small } })
  const back = await $.ui.mount({ plugin: 'kulissen', component: 'Backdrop', requestId: 'b', surface: 'desktop', props: { scene: 'eigenes', plugin: 'kulissen', glass: false } } as const)
  const pane = await $.ui.mount(PANE)
  const shown = async () => String((await back.find({ type: 'Svg' }))?.props.source)
  await pane.select({ key: 'look', value: 'weltall' })
  await pane.press({ key: 'krabbe' })
  expect((await shown()).includes('#bfe6f5')).toBe(true)
  await pane.input({ key: 'code', text: 'krabbe:pokal.geweih.rotnase.schnee.3aa0ff', kind: 'submit' })
  expect((await shown()).includes('#bfe6f5')).toBe(false)
  await $.command.run({ command: 'kulisse', args: 'eigenes' } as any)
  expect((await shown()).startsWith('<svg')).toBe(true)
  await back.unmount()
  await pane.unmount()
})

for (const isSoft of [false, true]) {
  test(`a stored picture is accepted as a backdrop, ${isSoft ? 'soft' : 'sharp'}`, async ($, on) => {
    const d = drawing(noisy(480, 300))
    keep(on, { settings: { ...START, look: 'eigenes', picture: 'abc', isSoft, crabs: { eigenes: true } }, 'bild:abc': { big: d.big, small: d.small } })
    const pane = await $.ui.mount(PANE)
    // Any change reads the default anew.
    await pane.press({ key: 'motion' })
    const back = await $.ui.mount({ plugin: 'kulissen', component: 'Backdrop', requestId: 'b', surface: 'desktop', props: { scene: 'eigenes', plugin: 'kulissen', glass: false } } as const)
    const svg = String((await back.find({ type: 'Svg' }))?.props.source)
    expect(svg.includes(d.big)).toBe(true)
    expect(svg.includes('url(#soft)')).toBe(isSoft)
    await back.unmount()
    await pane.unmount()
  })
}

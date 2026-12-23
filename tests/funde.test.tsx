import { expect, mock, test } from 'claude-code/testing'

import { lookColors, lookOf, LOOKS, veilOf } from '../hooks/looks'
import { drawing, extremes, readBitmap } from '../hooks/picture'
import type { Raster } from '../hooks/picture'
import { START } from '../hooks/register'

const PANE = {
  plugin: 'kulissen', component: 'Pane', requestId: 'kulissen', surface: 'desktop',
  props: { title: 'Kulissen', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const
const BACK = { plugin: 'kulissen', component: 'Backdrop', requestId: 'b', surface: 'desktop', props: { scene: 'eigenes', plugin: 'kulissen', glass: false } } as const
const A = 'krabbe:pokal.geweih.rotnase.schnee.3aa0ff'
const B = 'krabbe:denken.krone.keins.keiner.d97757'
const C = 'krabbe:laufen.samichlaus.schal.keiner.4a86c5'
const pic = (id: string) => ({ id, name: `Bild ${id}`, mean: '#808080', isDark: true, thumb: '<svg/>' })
const body = (id: string) => ({ big: `<g id="BIG-${id}"/>`, small: `<g id="SMALL-${id}"/>` })

/** A session over a store that stays in reach, so that a test can act as another chat. */
function world(on: any, first: Record<string, unknown> = {}, root = '/arbeit/laden') {
  const store: Record<string, any> = { ...first }
  const at = { root }
  const opened: string[] = []
  const scenes: unknown[] = []
  const clock = mock.clock(on, { now: Date.parse('2026-12-24T18:00Z') })
  on('store.get', (_: unknown, e: any) => ({ value: store[e.key] }))
  on('store.set', (_: unknown, e: any) => { store[e.key] = e.value; return { value: undefined } })
  on('store.delete', (_: unknown, e: any) => { delete store[e.key]; return { value: undefined } })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.open', (_: unknown, e: any) => { opened.push(e.id); return { value: undefined } })
  on('command.register', () => ({ value: undefined }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '+0100\n', stderr: '' } }))
  on('env.get', () => ({ value: undefined }))
  on('fs.exists', () => ({ value: false }))
  on('session.root', () => ({ value: at.root }))
  on('session.start', () => ({ cwd: root }))
  on('turn.start', (_: unknown, e: any) => ({ text: e.text, turnId: e.turnId ?? 't' }))
  on('theme.set', (_: unknown, e: any) => { scenes.push(e.backdrop?.scene); return { value: { isDrawn: false, reason: 'test' } } })
  return { store, clock, scenes, opened, at }
}
const start = ($: any) => $.session.start({ cwd: '/arbeit/laden', source: 'startup' })
const run = async ($: any, args: string) => (await $.command.run({ command: 'kulisse', args })).text as string
const sourceOf = async (ui: any) => String((await ui.find({ type: 'Svg' }))?.props.source)
const projects = (store: Record<string, any>) => Object.keys(store).filter(k => k.startsWith('projekt:'))

test('a crab another chat kept stays, whatever a chat with its own look does', async ($, on) => {
  const { store } = world(on, { settings: START })
  await start($)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'nur-chat' })
  store.settings = { ...store.settings, favorites: [A, B] }
  await ui.input({ key: 'code', text: C, kind: 'submit' })
  await ui.press({ key: 'merken' })
  expect(store.settings.favorites).toEqual([C, A, B])
  store.settings = { ...store.settings, favorites: [C, A, B, 'krabbe:denken.keiner.keins.keiner.4e9a5c'] }
  await ui.press({ key: `weg:${A}` })
  expect(store.settings.favorites.length).toBe(3)
  store.settings = { ...store.settings, favorites: [A, B] }
  await ui.press({ key: 'reset' })
  await ui.press({ key: 'als-standard' })
  expect(store.settings.favorites).toEqual([A, B])
  await ui.unmount()
})

test('a removed picture gives way to the next one, in the default and in a new chat', async ($, on) => {
  const { store } = world(on, { settings: { ...START, look: 'eigenes', picture: 'aaa' }, bilder: [pic('aaa'), pic('bbb')], 'bild:aaa': body('aaa'), 'bild:bbb': body('bbb') })
  await start($)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'nur-chat' })
  await ui.press({ key: 'bild:bbb' })
  await ui.press({ key: 'bildweg:aaa' })
  expect(store.settings.picture).toBe('bbb')
  await ui.unmount()
})

test('a setting that points at no picture draws the first there is, with none a real scene', async ($, on) => {
  const { store, scenes } = world(on, { settings: { ...START, look: 'eigenes', picture: 'weg1' }, bilder: [pic('ccc')], 'bild:ccc': body('ccc') })
  await start($)
  const back = await $.ui.mount(BACK)
  expect(await sourceOf(back)).toContain('BIG-ccc')
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'bildweg:ccc' })
  expect(store.bilder).toEqual([])
  expect((await back.find({ type: 'Svg' }))?.props.alt).toBe('Kulisse Nachtschicht')
  expect(scenes[scenes.length - 1]).toBe('nachtschicht')
  await back.unmount()
  await ui.unmount()
})

test('with no picture yet the scene stays, and the picker is there', async ($, on) => {
  const { store, opened } = world(on, { settings: { ...START, look: 'bergsee' } })
  await start($)
  for (const args of ['eigenes', 'eigenes chat', 'eigenes projekt']) expect(await run($, args)).toBe('Noch kein Bild. Wähle zuerst eines aus.')
  expect(opened.length).toBe(3)
  expect([store.settings.look, projects(store).length]).toEqual(['bergsee', 0])
  const ui = await $.ui.mount(PANE)
  expect(await ui.find({ key: 'als-standard' })).toBeUndefined()
  expect(await ui.find({ key: 'bild' })).toBeDefined()
  await ui.select({ key: 'look', value: 'winter' })
  expect(await ui.find({ key: 'bild' })).toBeUndefined()
  await ui.select({ key: 'look', value: 'eigenes' })
  expect(await ui.find({ key: 'bild' })).toBeDefined()
  expect(store.settings.look).toBe('winter')
  expect((await ui.find({ type: 'Svg' }))?.props.alt).toBe('Vorschau der Kulisse Winter')
  // Another chat adds one meanwhile: a press on it shows it.
  store.bilder = [pic('ddd')]
  store['bild:ddd'] = body('ddd')
  await ui.select({ key: 'look', value: 'eigenes' })
  await ui.press({ key: 'bild:ddd' })
  expect([store.settings.look, store.settings.picture]).toEqual(['eigenes', 'ddd'])
  await ui.unmount()
})

test('opening the pane brings in what another chat added', async ($, on) => {
  const { store } = world(on, { settings: { ...START, look: 'eigenes', picture: 'aaa' }, bilder: [pic('aaa')], 'bild:aaa': body('aaa') })
  await start($)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'nur-chat' })
  store.bilder = [pic('aaa'), pic('ccc')]
  store['bild:ccc'] = body('ccc')
  store.settings = { ...store.settings, favorites: [A] }
  await run($, '')
  expect(await ui.find({ key: 'bild:ccc' })).toBeDefined()
  expect(await ui.find({ key: `trag:${A}` })).toBeDefined()
  await ui.unmount()
})

test('a chat left open for hours dresses the crab for the hour', async ($, on) => {
  const { clock } = world(on, { settings: { ...START, crab: 'auto' } })
  await start($)
  const back = await $.ui.mount(BACK)
  const turn = () => $.turn.start({ text: 'hallo', turnId: 't' } as any)
  await turn()
  const first = await sourceOf(back)
  await clock.advance(4 * 3_600_000)
  await turn()
  const later = await sourceOf(back)
  expect(later === first).toBe(false)
  await start($)
  await turn()
  expect(await sourceOf(back)).toBe(later)
  await back.unmount()
})

/** A bitmap one row high, with alpha. */
function row(pixels: number[][]): Uint8Array {
  const b = new Uint8Array(54 + pixels.length * 4)
  const v = new DataView(b.buffer)
  b.set([0x42, 0x4d])
  v.setUint32(10, 54, true)
  v.setInt32(18, pixels.length, true)
  v.setInt32(22, 1, true)
  v.setUint16(28, 32, true)
  pixels.forEach(([r, g, bl, a], i) => b.set([bl, g, r, a] as number[], 54 + i * 4))
  return b
}

test('clear pixels take a calm ground, which a dark logo still stands out from', () => {
  const [r, , , , , , r2, , , r3] = [...(readBitmap(row([[20, 20, 20, 255], [0, 0, 0, 0], [20, 20, 20, 128], [20, 20, 20, 255]]))?.rgb ?? [])] as number[]
  expect([r, r3]).toEqual([20, 20])
  const ground = readBitmap(row([[20, 20, 20, 255], [0, 0, 0, 0]]))?.rgb[3] as number
  expect(ground > 70 && ground < 140).toBe(true)
  expect((r2 as number) > 20 && (r2 as number) < ground).toBe(true)
  // Some writers leave the fourth byte at 0 for a picture with no alpha.
  expect([...(readBitmap(row([[9, 8, 7, 0], [6, 5, 4, 0]]))?.rgb ?? [])]).toEqual([9, 8, 7, 6, 5, 4])
})

const parts = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const light = (c: number[]) => {
  const [r, g, b] = c.map(v => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: number[], b: number[]) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
/** A picture in two flat halves, the upper one `part` of its height. */
function halves(top: number[], bottom: number[], part: number): Raster {
  const rgb = new Uint8Array(480 * 300 * 3)
  for (let i = 0; i < 480 * 300; i += 1) rgb.set(Math.floor(i / 480) < 300 * part ? top : bottom, i * 3)
  return { width: 480, height: 300, rgb }
}

test('the veil over a picture is dense enough for its brightest and darkest parts', () => {
  for (const [top, bottom, part] of [[[214, 230, 245], [40, 58, 44], 0.4], [[255, 255, 255], [0, 0, 0], 0.3], [[255, 255, 255], [0, 0, 0], 0.8]] as [number[], number[], number][]) {
    const d = drawing(halves(top, bottom, part))
    const picture = { ...pic('a'), mean: d.mean, isDark: d.isDark, thumb: d.thumb }
    const look = lookOf('eigenes', picture)
    const tones = (look.dark ?? look.light) as Record<string, string>
    for (const glass of ['offen', 'leicht', 'weich', 'dicht']) {
      const { opacity } = veilOf('eigenes', glass, picture)
      expect(opacity <= 0.9).toBe(true)
      for (const under of [top, bottom]) {
        const seen = parts(tones['surface-0'] as string).map((c, i) => c * opacity + (under[i] as number) * (1 - opacity))
        expect(contrast(parts(tones['text-secondary'] as string), seen) > 4.4).toBe(true)
        expect(contrast(parts(tones['text-muted'] as string), seen) > 3).toBe(true)
      }
    }
  }
  // A calm picture, and one whose drawing says nothing, keep the veil of the level.
  const calm = drawing(halves([40, 50, 60], [30, 40, 50], 0.5))
  expect(veilOf('eigenes', 'leicht', { ...pic('a'), mean: calm.mean, isDark: calm.isDark, thumb: calm.thumb })).toEqual(veilOf('eigenes', 'leicht'))
  expect(veilOf('eigenes', 'leicht', pic('a'))).toEqual(veilOf('eigenes', 'leicht'))
  expect(extremes('<svg/>')).toBe(undefined)
})

test('a project has a look of its own, for its chats and its worktrees, and no other', async ($, on) => {
  const { store, scenes, at } = world(on, { settings: { ...START, look: 'bergsee', favorites: [A] } })
  await start($)
  expect(await run($, 'winter projekt')).toBe('Kulisse «Winter» eingestellt, für dieses Projekt.')
  expect(store.settings.look).toBe('bergsee')
  expect(projects(store).length).toBe(1)
  expect(JSON.stringify(store).includes('laden')).toBe(false)
  // A later change stays with the project.
  expect(await run($, 'weltall')).toBe('Kulisse «Weltall» eingestellt, für dieses Projekt.')
  expect(store.settings.look).toBe('bergsee')
  at.root = '/arbeit/laden/.claude/worktrees/kasse'
  await start($)
  expect(scenes[scenes.length - 1]).toBe('weltall')
  at.root = '/arbeit/garten'
  await start($)
  expect(scenes[scenes.length - 1]).toBe('bergsee')
})

test('chat comes before project, project before default, and each way back leads one step down', async ($, on) => {
  const { store, scenes, clock } = world(on, { settings: { ...START, look: 'bergsee', favorites: [A] } })
  await start($)
  const ui = await $.ui.mount(PANE)
  const last = () => scenes[scenes.length - 1]
  await ui.press({ key: 'projekt' })
  expect(await ui.find({ key: 'projekt' })).toBeUndefined()
  await ui.select({ key: 'look', value: 'winter' })
  expect(await run($, 'ruhe chat')).toBe('Kulisse «Ruhe» eingestellt, nur in diesem Chat.')
  await ui.input({ key: 'code', text: C, kind: 'submit' })
  await ui.press({ key: 'merken' })
  expect(store.settings.favorites).toEqual([C, A])
  await clock.advance(20_000)
  expect(last()).toBe('ruhe')
  expect((await ui.find({ key: 'zum-standard' }))?.text).toBe('Zurück zum Projekt')
  expect(await run($, 'standard')).toBe('Dieser Chat zeigt wieder die Kulisse dieses Projekts.')
  expect(last()).toBe('winter')
  // Another chat of the project changes it: this one follows, with the crabs of the default.
  const key = projects(store)[0] as string
  store[key] = { ...store[key], look: 'werkstatt', favorites: [B] }
  await clock.advance(20_000)
  expect(last()).toBe('werkstatt')
  expect(await ui.find({ key: `trag:${C}` })).toBeDefined()
  expect(await ui.find({ key: `trag:${B}` })).toBeUndefined()
  expect(await run($, 'standard')).toBe('Dieses Projekt zeigt wieder die Standard-Kulisse.')
  expect([last(), projects(store).length]).toEqual(['bergsee', 0])
  expect(await run($, 'standard')).toBe('Dieser Chat zeigt wieder die Standard-Kulisse.')
  await ui.unmount()
})

test('a project look made the default shows here as the default', async ($, on) => {
  const { store } = world(on, { settings: { ...START, look: 'bergsee' } })
  await start($)
  await run($, 'winter projekt')
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'als-standard' })
  expect([store.settings.look, projects(store).length]).toEqual(['winter', 0])
  expect(await ui.find({ key: 'projekt' })).toBeDefined()
  await ui.unmount()
})

test('pale words stand on the light scenes', () => {
  // The darkest tone that covers a good part of the words' column, read off the drawn scenes.
  for (const [look, under] of [['bergsee', '#7e93a5'], ['pixelwelt', '#a47a52'], ['herbstwald', '#a9804f']] as const) {
    expect(lookColors(look, 'kulisse').problems.filter(p => p.startsWith("Desktop won't paint"))).toEqual([])
    const tones = LOOKS[look].light as Record<string, string>
    const { opacity } = veilOf(look, 'leicht')
    const seen = parts(tones['surface-0'] as string).map((c, i) => c * opacity + (parts(under)[i] as number) * (1 - opacity))
    expect(contrast(parts(tones['text-muted'] as string), seen) >= 4.4).toBe(true)
  }
})

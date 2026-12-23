import { expect, mock, test } from 'claude-code/testing'

import { START } from '../hooks/register'

const PANE = {
  plugin: 'kulissen', component: 'Pane', requestId: 'kulissen', surface: 'desktop',
  props: { title: 'Kulissen', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const
const BACK = { plugin: 'kulissen', component: 'Backdrop', requestId: 'b', surface: 'desktop', props: { scene: 'eigenes', plugin: 'kulissen', glass: false } } as const
const pic = (id: string, isDark: boolean) => ({ id, name: `Bild ${id}`, mean: isDark ? '#202020' : '#e0e0e0', isDark, thumb: '<svg/>' })
const body = (id: string) => ({ big: `<g id="BIG-${id}"/>`, small: `<g id="SMALL-${id}"/>` })

function world(on: any, first: Record<string, unknown>) {
  const store: Record<string, any> = { ...first }
  const themes: any[] = []
  mock.clock(on, { now: Date.parse('2026-12-24T18:00Z') })
  on('store.get', (_: unknown, e: any) => ({ value: store[e.key] }))
  on('store.set', (_: unknown, e: any) => { store[e.key] = e.value; return { value: undefined } })
  on('store.delete', (_: unknown, e: any) => { delete store[e.key]; return { value: undefined } })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.open', () => ({ value: undefined }))
  on('command.register', () => ({ value: undefined }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '+0100\n', stderr: '' } }))
  on('env.get', () => ({ value: undefined }))
  on('fs.exists', () => ({ value: false }))
  on('session.root', () => ({ value: '/arbeit/laden' }))
  on('session.start', () => ({ cwd: '/arbeit/laden' }))
  on('theme.set', (_: unknown, e: any) => { themes.push(e); return { value: { isDrawn: false, reason: 'test' } } })
  on('theme.clear', () => ({ value: undefined }))
  return { store, themes }
}
const start = ($: any) => $.session.start({ cwd: '/arbeit/laden', source: 'startup' })
const run = async ($: any, args: string) => (await $.command.run({ command: 'kulisse', args })).text as string
const projects = (store: Record<string, any>) => Object.keys(store).filter(k => k.startsWith('projekt:'))

test('a picture that another chat removed gives way here too, in the drawing and in the colors', async ($, on) => {
  const { store, themes } = world(on, { settings: { ...START, look: 'eigenes', picture: 'aaa' }, bilder: [pic('aaa', false), pic('bbb', true)], 'bild:aaa': body('aaa'), 'bild:bbb': body('bbb') })
  await start($)
  const back = await $.ui.mount(BACK)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'nur-chat' })
  const before = JSON.stringify(themes[themes.length - 1].colors)
  store.bilder = [pic('bbb', true)]
  delete store['bild:aaa']
  store.settings = { ...store.settings, picture: 'bbb' }
  await run($, '')
  expect(String((await back.find({ type: 'Svg' }))?.props.source)).toContain('BIG-bbb')
  expect(JSON.stringify(themes[themes.length - 1].colors) === before).toBe(false)
  await back.unmount()
  await ui.unmount()
})

test('a broken project entry and an old default are still read', async ($, on) => {
  const { store, themes } = world(on, { settings: { look: 'bergsee', crab: 'keine', favorites: ['krabbe:denken.krone.keins.keiner.d97757'] } })
  await start($)
  expect(themes[themes.length - 1].backdrop.scene).toBe('bergsee')
  await run($, 'winter projekt')
  store[projects(store)[0] as string] = { look: 'gibtsnicht', crabs: 7 }
  await start($)
  expect(themes[themes.length - 1].backdrop.scene).toBe('nachtschicht')
  expect(await run($, 'aus projekt')).toBe('Kulisse ausgeschaltet, für dieses Projekt.')
  expect(await run($, 'standard')).toBe('Dieses Projekt zeigt wieder die Standard-Kulisse.')
  expect(store.settings.favorites.length).toBe(1)
  expect(themes[themes.length - 1].backdrop.scene).toBe('bergsee')
})

test('the last picture gone, a real scene stands in, in its own colors', async ($, on) => {
  const { store, themes } = world(on, { settings: { ...START, look: 'eigenes', picture: 'aaa' }, bilder: [pic('aaa', false)], 'bild:aaa': body('aaa') })
  await start($)
  const back = await $.ui.mount(BACK)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'nur-chat' })
  store.bilder = []
  delete store['bild:aaa']
  await run($, '')
  expect((await back.find({ type: 'Svg' }))?.props.alt).toBe('Kulisse Nachtschicht')
  expect(themes[themes.length - 1].backdrop.scene).toBe('nachtschicht')
  await back.unmount()
  await ui.unmount()
})

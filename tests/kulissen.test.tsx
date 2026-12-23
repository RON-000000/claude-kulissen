import { expect, test } from 'claude-code/testing'

import { lookColors, LOOKS } from '../hooks/looks'
import { restore } from '../hooks/register'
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
    const svg = scene({ look, crab: 'klotz', hat: 'zauberer', color: 'gold', motion: false, isBusy: false })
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
  expect(restore(saved[0]).hat).toBe('samichlaus')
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

import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { KulissenSettings } from '../types'
import { ACCENTS, GLASS, LOOKS, themeOf } from './looks'
import { scene } from './scenes'
import type { LookId } from './scenes'
import { CRABS, CRAB_COLORS, HATS } from './sprites'

const PANE = 'kulissen'
const STORE_KEY = 'settings'
const START: KulissenSettings = { look: 'nachtschicht', crab: 'schere', hat: 'kopfhoerer', color: 'terrakotta', accent: 'kulisse', glass: 'mittel', motion: true }

const settings = atom({ plugin: 'kulissen', key: 'settings' } as const, START, { shape: 'settings-1' })
const busy = atom({ plugin: 'kulissen', key: 'busy' } as const, false)

const options = (table: Record<string, { label: string }>) => Object.entries(table).map(([value, { label }]) => ({ value, label }))
const LOOK_OPTIONS = [...options(LOOKS), { value: 'aus', label: 'Aus (Standard-Ansicht)' }]
const CRAB_OPTIONS = [...options(CRABS), { value: 'keine', label: 'Keine Krabbe' }]
const CHOICES: { [K in keyof KulissenSettings]: readonly string[] | undefined } = {
  look: LOOK_OPTIONS.map(o => o.value),
  crab: CRAB_OPTIONS.map(o => o.value),
  hat: Object.keys(HATS),
  color: Object.keys(CRAB_COLORS),
  accent: Object.keys(ACCENTS),
  glass: Object.keys(GLASS),
  motion: undefined,
}

/** What an older version stored, with every value this version does not know left at its default. */
export function restore(stored: unknown): KulissenSettings {
  const from = typeof stored === 'object' && stored !== null ? (stored as Record<string, unknown>) : {}
  const out: Record<string, unknown> = { ...START }
  for (const [key, known] of Object.entries(CHOICES)) {
    const value = from[key]
    if (known ? typeof value === 'string' && known.includes(value) : typeof value === 'boolean') out[key] = value
  }
  return out as KulissenSettings
}

async function show($: EngineInterface, s: KulissenSettings): Promise<void> {
  if (s.look === 'aus') await $.theme.clear()
  else await $.theme.set(themeOf(s.look, s))
}

async function change($: EngineInterface, patch: Partial<KulissenSettings>): Promise<void> {
  const next = { ...(await read($, settings)), ...patch }
  await update($, settings, () => next)
  await $.store.set(STORE_KEY, next)
  await show($, next)
}

const pickLook = (value: string): Partial<KulissenSettings> =>
  value === 'aus' ? { look: 'aus' } : { look: value as LookId, ...LOOKS[value as LookId].preset }

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'kulisse', description: 'Kulisse, Krabbe und Farben der Desktop-App einstellen' })
    const saved = restore(await $.store.get(STORE_KEY).catch(() => undefined))
    await update($, settings, () => saved)
    if (saved.look !== 'aus') await show($, saved)
    return next(e)
  })

  on('command.run', { command: 'kulisse' }, async ($, e) => {
    const word = (e.args ?? '').trim().toLowerCase()
    if (CHOICES.look?.includes(word)) {
      await change($, pickLook(word))
      return { text: word === 'aus' ? 'Kulisse ausgeschaltet.' : `Kulisse «${LOOKS[word as LookId].label}» eingestellt.` }
    }
    await $.ui.open({ id: PANE, title: 'Kulissen' })
    return { text: 'Der Konfigurator ist offen.' }
  })

  // The crab bobs while the main conversation works and waits with a mark after it.
  on('turn.start', async ($, e, next) => {
    if (!e.agentId) await update($, busy, () => true)
    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    if (!('agentId' in e) || !e.agentId) await update($, busy, () => false)
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const s = await read($, settings)
    if (s.look === 'aus') return next(e)
    const { Svg } = $.ui.resolve(e)
    return <Svg source={scene({ ...s, look: s.look, isBusy: await read($, busy) })} alt={`Kulisse ${LOOKS[s.look].label}`} isInteractive />
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Select } = $.ui.resolve(e)
    const s = await read($, settings)
    return (
      <Box flexDirection="column" gap={1}>
        <Text bold>Kulisse</Text>
        <Select key="look" label="Szene" options={LOOK_OPTIONS} value={s.look} onSelect={v => void change($, pickLook(v))} />
        <Text dimColor>{s.look === 'aus' ? 'Es gilt die Standard-Ansicht der App.' : LOOKS[s.look].note}</Text>
        <Select key="accent" label="Akzentfarbe" options={options(ACCENTS)} value={s.accent} onSelect={v => void change($, { accent: v as KulissenSettings['accent'] })} />
        <Select key="glass" label="Flächen" options={options(GLASS)} value={s.glass} onSelect={v => void change($, { glass: v as KulissenSettings['glass'] })} />
        <Text bold>Krabbe</Text>
        <Select key="crab" label="Form" options={CRAB_OPTIONS} value={s.crab} onSelect={v => void change($, { crab: v as KulissenSettings['crab'] })} />
        <Select key="hat" label="Hut" options={options(HATS)} value={s.hat} onSelect={v => void change($, { hat: v as KulissenSettings['hat'] })} />
        <Select key="color" label="Farbe" options={options(CRAB_COLORS)} value={s.color} onSelect={v => void change($, { color: v as KulissenSettings['color'] })} />
        <Box flexDirection="row" gap={1}>
          <Button key="motion" onPress={() => void change($, { motion: !s.motion })}>{s.motion ? 'Bewegung anhalten' : 'Bewegung einschalten'}</Button>
          <Button key="reset" dimColor onPress={() => void change($, START)}>Zurücksetzen</Button>
        </Box>
      </Box>
    )
  })
}

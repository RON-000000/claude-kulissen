import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { KulissenSettings } from '../types'
import { castFor, toneFor } from './characters'
import { FACES, HATS, TONES } from './figure'
import type { FaceId, HatId, Outfit, ToneId } from './figure'
import { ACCENTS, GLASS, LOOKS, themeOf } from './looks'
import { minutesOffset, momentOf } from './moment'
import { scene } from './scenes'
import type { LookId } from './scenes'

const PANE = 'kulissen'
const STORE_KEY = 'settings'
export const START: KulissenSettings = { look: 'nachtschicht', crab: 'auto', hat: 'keiner', face: 'keins', color: 'zufaellig', accent: 'kulisse', glass: 'leicht', motion: true }

const settings = atom({ plugin: 'kulissen', key: 'settings' } as const, START, { shape: 'settings-2' })
const busy = atom({ plugin: 'kulissen', key: 'busy' } as const, false)
// Local time in ms, taken anew at each start: it picks the crab of the day.
const day = atom({ plugin: 'kulissen', key: 'day' } as const, 0)

const options = (table: Record<string, string | { label: string }>) => Object.entries(table).map(([value, t]) => ({ value, label: typeof t === 'string' ? t : t.label }))
const LOOK_OPTIONS = [...options(LOOKS), { value: 'aus', label: 'Aus (Standard-Ansicht)' }]
const CRAB_OPTIONS = [{ value: 'auto', label: 'Passend zum Tag' }, { value: 'fest', label: 'Selbst angezogen' }, { value: 'keine', label: 'Keine Krabbe' }]
const COLOR_OPTIONS = [{ value: 'zufaellig', label: 'Zufällig' }, ...options(TONES)]
const CHOICES: Record<string, readonly string[]> = {
  look: LOOK_OPTIONS.map(o => o.value), crab: CRAB_OPTIONS.map(o => o.value), color: COLOR_OPTIONS.map(o => o.value),
  hat: Object.keys(HATS), face: Object.keys(FACES), accent: Object.keys(ACCENTS), glass: Object.keys(GLASS),
}

/** What an older version stored, with every value this version does not know left at its default. */
export function restore(stored: unknown): KulissenSettings {
  const from = typeof stored === 'object' && stored !== null ? (stored as Record<string, unknown>) : {}
  const out: Record<string, unknown> = { ...START }
  for (const [key, known] of Object.entries(CHOICES)) if (typeof from[key] === 'string' && known.includes(from[key])) out[key] = from[key]
  if (typeof from.motion === 'boolean') out.motion = from.motion
  return out as KulissenSettings
}

export function outfitOf(s: KulissenSettings, local: number): Outfit | undefined {
  if (s.crab === 'keine') return undefined
  const seed = `tag${Math.floor(local / 10_800_000)}`
  const tone = s.color in TONES ? (s.color as ToneId) : toneFor(seed, new Set())
  if (s.crab === 'fest') return { tone, hat: s.hat as HatId, face: s.face as FaceId, sky: 'keiner' }
  const who = castFor(seed, momentOf(local), new Set())
  return { tone, hat: who.hat, face: who.face, sky: 'keiner' }
}

async function show($: EngineInterface, s: KulissenSettings): Promise<void> {
  if (s.look === 'aus') await $.theme.clear()
  else await $.theme.set(themeOf(s.look as LookId, s))
}

async function change($: EngineInterface, patch: Partial<KulissenSettings>): Promise<void> {
  const next = { ...(await read($, settings)), ...patch }
  await update($, settings, () => next)
  await $.store.set(STORE_KEY, next)
  await show($, next)
}

async function readClock($: EngineInterface): Promise<void> {
  const now = await $.clock.now()
  const minutes = await $.process.run(['date', '+%z'], { timeoutMs: 3000 }).then(out => minutesOffset(out.stdout), () => 0)
  await update($, day, () => now + minutes * 60_000)
}

const pickLook = (value: string): Partial<KulissenSettings> => (value === 'aus' ? { look: 'aus' } : { look: value, ...LOOKS[value as LookId].preset })

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'kulisse', description: 'Kulisse, Krabbe und Farben der Desktop-App einstellen' })
    await readClock($).catch(() => undefined)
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

  // The crab works while the main conversation does, and rests after it.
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
    const crab = outfitOf(s, await read($, day))
    // With no crab nothing in the picture follows the work, so it is not drawn again for it.
    const isBusy = crab ? await read($, busy) : false
    return <Svg source={scene({ look: s.look as LookId, motion: s.motion, isBusy, ...(crab ? { crab } : {}) })} alt={`Kulisse ${LOOKS[s.look as LookId].label}`} isInteractive />
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Select } = $.ui.resolve(e)
    const s = await read($, settings)
    return (
      <Box flexDirection="column" gap={1}>
        <Text bold>Kulisse</Text>
        <Select key="look" label="Szene" options={LOOK_OPTIONS} value={s.look} onSelect={v => void change($, pickLook(v))} />
        <Text dimColor>{s.look === 'aus' ? 'Es gilt die Standard-Ansicht der App.' : LOOKS[s.look as LookId].note}</Text>
        <Select key="glass" label="Schleier hinter dem Text" options={options(GLASS)} value={s.glass} onSelect={v => void change($, { glass: v })} />
        <Select key="accent" label="Akzentfarbe" options={options(ACCENTS)} value={s.accent} onSelect={v => void change($, { accent: v })} />
        <Text bold>Krabbe</Text>
        <Select key="crab" label="Krabbe" options={CRAB_OPTIONS} value={s.crab} onSelect={v => void change($, { crab: v as KulissenSettings['crab'] })} />
        {s.crab !== 'keine' && <Select key="color" label="Farbe" options={COLOR_OPTIONS} value={s.color} onSelect={v => void change($, { color: v })} />}
        {s.crab === 'fest' && <Select key="hat" label="Hut" options={options(HATS)} value={s.hat} onSelect={v => void change($, { hat: v })} />}
        {s.crab === 'fest' && <Select key="face" label="Gesicht" options={options(FACES)} value={s.face} onSelect={v => void change($, { face: v })} />}
        <Box flexDirection="row" gap={1}>
          <Button key="motion" onPress={() => void change($, { motion: !s.motion })}>{s.motion ? 'Bewegung anhalten' : 'Bewegung einschalten'}</Button>
          <Button key="reset" dimColor onPress={() => void change($, START)}>Zurücksetzen</Button>
        </Box>
      </Box>
    )
  })
}

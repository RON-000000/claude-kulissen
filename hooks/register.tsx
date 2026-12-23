import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { KulissenSettings } from '../types'
import { castFor, CHARACTERS, toneFor } from './characters'
import { codeOf, crabOf } from './code'
import type { Crab } from './code'
import { FACES, figure, HATS, POSES, shellOf, SKIES, TONES } from './figure'
import type { FaceId, HatId, Outfit, Pose, SkyId, Tone } from './figure'
import { ACCENTS, GLASS, LOOKS, themeOf } from './looks'
import { minutesOffset, momentOf } from './moment'
import { preview } from './preview'
import { scene } from './scenes'
import type { LookId, SceneSettings } from './scenes'
import { readFavorite, writeFavorite } from './shared'

const PANE = 'kulissen'
const STORE_KEY = 'settings'
export const START: KulissenSettings = { look: 'nachtschicht', crab: 'auto', pose: 'szene', hat: 'keiner', face: 'keins', sky: 'keiner', color: 'zufaellig', accent: 'kulisse', glass: 'leicht', motion: true, favorites: [] }
const MAX_FAVORITES = 12

const settings = atom({ plugin: 'kulissen', key: 'settings' } as const, START, { shape: 'settings-3' })
const busy = atom({ plugin: 'kulissen', key: 'busy' } as const, false)
// Local time in ms, taken anew at each start: it picks the crab of the day.
const day = atom({ plugin: 'kulissen', key: 'day' } as const, 0)

// The code of the favorite crab that all crab mods share, and the character worn for the task at hand.
const shared = atom({ plugin: 'kulissen', key: 'favorite' } as const, '')
const dressed = atom({ plugin: 'kulissen', key: 'dressed' } as const, '')

const options = (table: Record<string, string | { label: string }>) => Object.entries(table).map(([value, t]) => ({ value, label: typeof t === 'string' ? t : t.label }))
const LOOK_OPTIONS = [...options(LOOKS), { value: 'aus', label: 'Aus (Standard-Ansicht)' }]
const CRAB_OPTIONS = [{ value: 'auto', label: 'Lieblingskrabbe, sonst zufällig' }, { value: 'fest', label: 'Selbst angezogen' }, { value: 'keine', label: 'Keine Krabbe' }]
const POSE_OPTIONS = [{ value: 'szene', label: 'Passend zur Szene' }, ...options(POSES).map(o => ({ ...o, label: ({ ziel: 'fertig: Flagge', pokal: 'fertig: Pokal', konfetti: 'fertig: Konfetti' } as Record<string, string>)[o.value] ?? o.label }))]
const COLOR_OPTIONS = [{ value: 'zufaellig', label: 'Zufällig' }, ...options(TONES)]
const CHOICES: Record<string, readonly string[]> = {
  look: LOOK_OPTIONS.map(o => o.value), crab: CRAB_OPTIONS.map(o => o.value), pose: POSE_OPTIONS.map(o => o.value), sky: Object.keys(SKIES),
  hat: Object.keys(HATS), face: Object.keys(FACES), accent: Object.keys(ACCENTS), glass: Object.keys(GLASS),
}

const isColor = (c: string) => COLOR_OPTIONS.some(o => o.value === c) || /^#[0-9a-f]{6}$/.test(c)

/** What an older version stored, with every value this version does not know left at its default. */
export function restore(stored: unknown): KulissenSettings {
  const from = typeof stored === 'object' && stored !== null ? (stored as Record<string, unknown>) : {}
  const out: Record<string, unknown> = { ...START }
  for (const [key, known] of Object.entries(CHOICES)) if (typeof from[key] === 'string' && known.includes(from[key])) out[key] = from[key]
  if (typeof from.color === 'string' && isColor(from.color)) out.color = from.color
  if (Array.isArray(from.favorites)) out.favorites = from.favorites.filter(f => typeof f === 'string' && crabOf(f)).slice(0, MAX_FAVORITES)
  if (typeof from.motion === 'boolean') out.motion = from.motion
  return out as KulissenSettings
}

export function outfitOf(s: KulissenSettings, local: number, favorite = '', task = ''): Outfit | undefined {
  if (s.crab === 'keine') return undefined
  const loved = s.crab === 'auto' ? crabOf(favorite)?.outfit : undefined
  if (loved) return loved
  const seed = `tag${Math.floor(local / 10_800_000)}`
  const tone = s.color === 'zufaellig' ? toneFor(seed, new Set()) : (s.color as Tone)
  if (s.crab === 'fest') return { tone, hat: s.hat as HatId, face: s.face as FaceId, sky: s.sky as SkyId }
  const who = CHARACTERS.find(c => c.id === task) ?? castFor(seed, momentOf(local), new Set())
  return { tone, hat: who.hat, face: who.face, sky: 'keiner' }
}

/** What a scene needs of the settings. */
export function pictureOf(s: KulissenSettings, local: number, isBusy: boolean, favorite = '', task = ''): SceneSettings {
  const crab = outfitOf(s, local, favorite, task)
  const pose = s.crab === 'fest' && s.pose !== 'szene' ? (s.pose as Pose) : undefined
  return { look: s.look as LookId, motion: s.motion, isBusy, ...(crab ? { crab } : {}), ...(pose ? { pose } : {}) }
}

/** The settings that put this very crab into the scenes. */
export const wear = ({ pose, outfit }: Crab): Partial<KulissenSettings> => ({ crab: 'fest', pose, hat: outfit.hat, face: outfit.face, sky: outfit.sky, color: outfit.tone })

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

async function recall($: EngineInterface): Promise<void> {
  const code = await readFavorite($)
  if (code !== (await read($, shared))) await update($, shared, () => code)
}

async function readClock($: EngineInterface): Promise<void> {
  const now = await $.clock.now()
  const minutes = await $.process.run(['date', '+%z'], { timeoutMs: 3000 }).then(out => minutesOffset(out.stdout), () => 0)
  await update($, day, () => now + minutes * 60_000)
}

// A crab of one's own stays on when the scene changes; else each scene brings its habit.
const pickLook = (value: string, now: KulissenSettings): Partial<KulissenSettings> =>
  value === 'aus' ? { look: 'aus' } : { look: value, ...(now.crab === 'fest' ? {} : LOOKS[value as LookId].preset) }

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'kulisse', description: 'Kulisse, Krabbe und Farben der Desktop-App einstellen' })
    await readClock($).catch(() => undefined)
    await recall($).catch(() => undefined)
    const saved = restore(await $.store.get(STORE_KEY).catch(() => undefined))
    await update($, settings, () => saved)
    if (saved.look !== 'aus') await show($, saved)
    return next(e)
  })

  on('command.run', { command: 'kulisse' }, async ($, e) => {
    const word = (e.args ?? '').trim().toLowerCase()
    if (CHOICES.look?.includes(word)) {
      await change($, pickLook(word, await read($, settings)))
      return { text: word === 'aus' ? 'Kulisse ausgeschaltet.' : `Kulisse «${LOOKS[word as LookId].label}» eingestellt.` }
    }
    const given = crabOf(word)
    if (given) {
      await change($, wear(given))
      return { text: 'Deine Krabbe steht jetzt in der Kulisse.' }
    }
    await $.ui.open({ id: PANE, title: 'Kulissen' })
    return { text: 'Der Konfigurator ist offen.' }
  })

  // The crab works while the main conversation does, and rests after it.
  on('turn.start', async ($, e, next) => {
    if (!e.agentId) {
      const local = await read($, day)
      const who = castFor(`tag${Math.floor(local / 10_800_000)}`, momentOf(local), new Set(), e.text)
      await update($, dressed, () => who.id)
      await recall($).catch(() => undefined)
      await update($, busy, () => true)
    }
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
    // With no crab nothing in the picture follows the work, so it is not drawn again for it.
    const isBusy = s.crab === 'keine' ? false : await read($, busy)
    return <Svg source={scene(pictureOf(s, await read($, day), isBusy, await read($, shared), await read($, dressed)))} alt={`Kulisse ${LOOKS[s.look as LookId].label}`} isInteractive />
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const elements = $.ui.resolve(e)
    const { Box, Text, Button, Select, Input } = elements
    const s = await read($, settings)
    const [local, loved, task] = await Promise.all([read($, day), read($, shared), read($, dressed)])
    // At work, as the scene stands most of the time one looks at it.
    const picture = s.look === 'aus' ? undefined : pictureOf(s, local, true, loved, task)
    const outfit = outfitOf(s, local, loved, task)
    const mine: Crab | undefined = outfit && { pose: s.crab === 'fest' && s.pose !== 'szene' ? (s.pose as Pose) : 'denken', outfit }
    const code = mine ? codeOf(mine) : ''
    const width = Math.max(240, Math.min(640, (e.props.bodyColumns ?? 60) * 7))
    const looks = Object.keys(LOOKS)
    const turn = (by: number) => {
      const at = looks.indexOf(s.look)
      return void change($, pickLook(looks[(at < 0 ? 0 : at + by + looks.length) % looks.length] as string, s))
    }
    return (
      <Box flexDirection="column" gap={1}>
        {picture && 'Svg' in elements && <elements.Svg source={preview(s, picture)} alt={`Vorschau der Kulisse ${LOOKS[picture.look].label}`} width={width} height={Math.round(width * 0.625)} isInteractive />}
        <Box flexDirection="row" gap={1}>
          <Button key="zurueck" onPress={() => turn(-1)}>Vorherige</Button>
          <Button key="weiter" onPress={() => turn(1)}>Nächste</Button>
        </Box>
        <Select key="look" label="Szene" options={LOOK_OPTIONS} value={s.look} onSelect={v => void change($, pickLook(v, s))} />
        <Text dimColor>{s.look === 'aus' ? 'Es gilt die Standard-Ansicht der App.' : LOOKS[s.look as LookId].note}</Text>
        <Select key="glass" label="Schleier hinter dem Text" options={options(GLASS)} value={s.glass} onSelect={v => void change($, { glass: v })} />
        <Select key="accent" label="Akzentfarbe" options={options(ACCENTS)} value={s.accent} onSelect={v => void change($, { accent: v })} />
        <Text bold>Krabbe</Text>
        <Select key="crab" label="Krabbe" options={CRAB_OPTIONS} value={s.crab} onSelect={v => void change($, { crab: v as KulissenSettings['crab'] })} />
        {mine && outfit && (
          <Box flexDirection="row" alignItems="center" gap={1}>
            {'Svg' in elements && <elements.Svg source={figure(mine.pose, outfit, s.motion)} alt="Deine Krabbe" width={150} height={120} isInteractive />}
            <Box flexDirection="column" gap={1}>
              <Text dimColor>{code}</Text>
              <Box flexDirection="row" gap={1}>
                <Button key="kopieren" onPress={() => void $.ui.copy({ text: code }).then(() => $.ui.toast('Krabben-Code kopiert.'), () => $.ui.toast('Kopieren hat nicht geklappt.'))}>Code kopieren</Button>
                {loved !== code && <Button key="ueberall" variant="primary" onPress={() => void writeFavorite($, code).then(() => recall($)).then(() => $.ui.toast('Deine Lieblingskrabbe gilt jetzt in allen Krabben-Mods.'), () => $.ui.toast('Speichern hat nicht geklappt.'))}>Überall verwenden</Button>}
                <Button key="merken" onPress={() => void change($, { favorites: [code, ...s.favorites.filter(f => f !== code)].slice(0, MAX_FAVORITES) })}>{s.favorites.includes(code) ? 'Gemerkt' : 'Merken'}</Button>
              </Box>
            </Box>
          </Box>
        )}
        {loved !== '' && (
          <Box flexDirection="row" alignItems="center" gap={1}>
            <Text dimColor>In allen Mods ist deine Lieblingskrabbe aktiv.</Text>
            <Button key="zufall" plain onPress={() => void writeFavorite($, '').then(() => recall($))}>Wieder auslosen</Button>
          </Box>
        )}
        <Input
          key="code"
          label="Code einfügen"
          placeholder="krabbe:laufen.samichlaus.schal.keiner.d97757"
          submitLabel="übernehmen"
          onSubmit={v => {
            const given = crabOf(v)
            if (given) void change($, wear(given))
            else $.ui.toast('Das ist kein Krabben-Code. Er beginnt mit krabbe: und kommt aus dem Krabben-Studio.')
          }}
        />
        {s.favorites.length > 0 && <Text bold>Gemerkte Krabben</Text>}
        {s.favorites.length > 0 && (
          <Box flexDirection="row" flexWrap="wrap" gap={1}>
            {s.favorites.map(f => {
              const one = crabOf(f)
              if (!one) return null
              return (
                <Box key={f} flexDirection="column">
                  <Button key={`trag:${f}`} plain label={`${HATS[one.outfit.hat].label}, ${POSES[one.pose]}`} onPress={() => void change($, wear(one))}>
                    {'Svg' in elements ? <elements.Svg source={figure(one.pose, one.outfit, false)} alt={HATS[one.outfit.hat].label} width={80} height={64} /> : <Text>{HATS[one.outfit.hat].label}</Text>}
                  </Button>
                  <Button key={`weg:${f}`} plain dimColor label="Entfernen" onPress={() => void change($, { favorites: s.favorites.filter(x => x !== f) })} />
                </Box>
              )
            })}
          </Box>
        )}
        {s.crab === 'fest' && <Select key="pose" label="Pose" options={POSE_OPTIONS} value={s.pose} onSelect={v => void change($, { pose: v })} />}
        {s.crab === 'fest' && <Select key="hat" label="Hut" options={options(HATS)} value={s.hat} onSelect={v => void change($, { hat: v })} />}
        {s.crab === 'fest' && <Select key="face" label="Gesicht" options={options(FACES)} value={s.face} onSelect={v => void change($, { face: v })} />}
        {s.crab === 'fest' && <Select key="sky" label="Wetter" options={options(SKIES)} value={s.sky} onSelect={v => void change($, { sky: v })} />}
        {s.crab !== 'keine' && (
          <Select
            key="color"
            label="Farbe"
            options={s.color.startsWith('#') ? [...COLOR_OPTIONS, { value: s.color, label: `Eigene (${s.color})` }] : COLOR_OPTIONS}
            value={s.color}
            onSelect={v => void change($, { color: v })}
          />
        )}
        {s.crab !== 'keine' && (
          <Input
            key="hex"
            label="Hexfarbe"
            placeholder={outfit ? shellOf(outfit.tone).base : '#d97757'}
            submitLabel="übernehmen"
            onSubmit={v => {
              const hex = `#${v.trim().replace(/^#/, '').toLowerCase()}`
              if (isColor(hex)) void change($, { color: hex })
              else $.ui.toast('Eine Hexfarbe hat sechs Stellen, zum Beispiel #3aa0ff.')
            }}
          />
        )}
        <Box flexDirection="row" gap={1}>
          <Button key="motion" onPress={() => void change($, { motion: !s.motion })}>{s.motion ? 'Bewegung anhalten' : 'Bewegung einschalten'}</Button>
          <Button key="reset" dimColor onPress={() => void change($, { ...START, favorites: s.favorites })}>Zurücksetzen</Button>
        </Box>
      </Box>
    )
  })
}

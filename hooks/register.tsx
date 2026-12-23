import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { KulissenSettings, Picture } from '../types'
import { addPicture, askForFile, bodyOf, dropPicture, MAX_PICTURES, readAlbum } from './album'
import { castFor, CHARACTERS, toneFor } from './characters'
import { codeOf, crabOf } from './code'
import type { Crab } from './code'
import { COSTUMES } from './costumes'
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
const SYNC_MS = 10_000
export const START: KulissenSettings = {
  look: 'nachtschicht', crab: 'szene', crabs: {}, pose: 'szene', hat: 'keiner', face: 'keins', sky: 'keiner', color: 'zufaellig',
  accent: 'kulisse', glass: 'leicht', motion: true, favorites: [], picture: '', isSoft: false,
}
const MAX_FAVORITES = 12

// What this chat shows. It follows the default in the store until the chat gets a look of its own.
const settings = atom({ plugin: 'kulissen', key: 'settings' } as const, START, { shape: 'settings-4' })
const FOLLOWS: KulissenSettings | null = null
const chat = atom({ plugin: 'kulissen', key: 'chat' } as const, FOLLOWS as KulissenSettings | null)
const NO_PICTURES: Picture[] = []
const album = atom({ plugin: 'kulissen', key: 'album' } as const, NO_PICTURES)
const busy = atom({ plugin: 'kulissen', key: 'busy' } as const, false)
// Local time in ms, taken anew at each start: it picks the crab of the day.
const day = atom({ plugin: 'kulissen', key: 'day' } as const, 0)

// The code of the favorite crab that all crab mods share, and the character worn for the task at hand.
const shared = atom({ plugin: 'kulissen', key: 'favorite' } as const, '')
const dressed = atom({ plugin: 'kulissen', key: 'dressed' } as const, '')

const options = (table: Record<string, string | { label: string }>) => Object.entries(table).map(([value, t]) => ({ value, label: typeof t === 'string' ? t : t.label }))
const LOOK_OPTIONS = [...options(LOOKS), { value: 'aus', label: 'Aus (Standard-Ansicht)' }]
const CRAB_OPTIONS = [{ value: 'szene', label: 'Passend zur Szene' }, { value: 'auto', label: 'Lieblingskrabbe, sonst zufällig' }, { value: 'fest', label: 'Selbst angezogen' }]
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
  if (typeof from.isSoft === 'boolean') out.isSoft = from.isSoft
  if (typeof from.picture === 'string' && /^[0-9a-z]{1,12}$/.test(from.picture)) out.picture = from.picture
  if (typeof from.crabs === 'object' && from.crabs !== null) {
    out.crabs = Object.fromEntries(Object.entries(from.crabs).filter(([look, isOn]) => Object.hasOwn(LOOKS, look) && typeof isOn === 'boolean'))
  } else if (from.crab === 'keine') {
    // Up to 0.3 one choice held for every scene: none here, or one's own crab in all of them.
    out.crabs = { [String(out.look)]: false }
  } else if (from.crab === 'fest') out.crabs = Object.fromEntries(Object.keys(LOOKS).map(look => [look, true]))
  else if (from.crab === 'auto') {
    out.crab = 'szene'
    if (out.look !== 'aus') out.crabs = { [String(out.look)]: true }
  }
  return out as KulissenSettings
}

/** Whether a scene shows a crab: as chosen for it, else as the scene comes. */
export const hasCrab = (s: KulissenSettings, look = s.look): boolean => look !== 'aus' && (s.crabs[look] ?? LOOKS[look as LookId].hasCrab)
const costumeOf = (s: KulissenSettings) => (s.crab === 'szene' ? COSTUMES[s.look as LookId] : undefined)

export function outfitOf(s: KulissenSettings, local: number, favorite = '', task = ''): Outfit | undefined {
  if (!hasCrab(s)) return undefined
  const loved = s.crab === 'fest' ? undefined : crabOf(favorite)?.outfit
  const costume = costumeOf(s)
  if (loved) return costume ? { tone: loved.tone, hat: costume.hat, face: costume.face, sky: 'keiner' } : loved
  const seed = `tag${Math.floor(local / 10_800_000)}`
  const tone = s.color === 'zufaellig' ? toneFor(seed, new Set()) : (s.color as Tone)
  if (s.crab === 'fest') return { tone, hat: s.hat as HatId, face: s.face as FaceId, sky: s.sky as SkyId }
  if (costume) return { tone, hat: costume.hat, face: costume.face, sky: 'keiner' }
  const who = CHARACTERS.find(c => c.id === task) ?? castFor(seed, momentOf(local), new Set())
  return { tone, hat: who.hat, face: who.face, sky: 'keiner' }
}

/** What a scene needs of the settings. */
export function pictureOf(s: KulissenSettings, local: number, isBusy: boolean, favorite = '', task = '', photo = ''): SceneSettings {
  const crab = outfitOf(s, local, favorite, task)
  const pose = s.crab === 'fest' && s.pose !== 'szene' ? (s.pose as Pose) : undefined
  const gear = costumeOf(s)?.gear
  return { look: s.look as LookId, motion: s.motion, isBusy, isSoft: s.isSoft, ...(crab ? { crab } : {}), ...(pose ? { pose } : {}), ...(gear ? { gear } : {}), ...(photo ? { photo } : {}) }
}

/** The settings that put this very crab into the scene that shows. */
export const wear = ({ pose, outfit }: Crab, now: KulissenSettings): Partial<KulissenSettings> => ({ crabs: { ...now.crabs, [now.look]: true }, crab: 'fest', pose, hat: outfit.hat, face: outfit.face, sky: outfit.sky, color: outfit.tone })

const pictureIn = (s: KulissenSettings, list: Picture[]) => (s.look === 'eigenes' ? list.find(p => p.id === s.picture) : undefined)

async function show($: EngineInterface, s: KulissenSettings): Promise<void> {
  if (s.look === 'aus') await $.theme.clear()
  else await $.theme.set(themeOf(s.look as LookId, s, pictureIn(s, await read($, album))))
}

/** The default of all chats. Where the store can't be read, what shows now, so that a change never resets the rest. */
const standard = async ($: EngineInterface) => $.store.get(STORE_KEY).then(restore, () => read($, settings))

/** Changes this chat's look: for itself where it has one of its own, else the default of all chats. */
async function change($: EngineInterface, patch: Partial<KulissenSettings>): Promise<void> {
  const own = await read($, chat)
  const next = { ...(own ? await read($, settings) : await standard($)), ...patch }
  await update($, settings, () => next)
  if (own) {
    await update($, chat, () => next, { lasts: 'transcript' })
    // Kept crabs are the person's, not the chat's.
    if (patch.favorites) await $.store.set(STORE_KEY, { ...(await standard($)), favorites: patch.favorites })
  } else await $.store.set(STORE_KEY, next)
  await show($, next)
}

/** Lets this chat go its own way, or follow the default again. */
async function setOwn($: EngineInterface, isOwn: boolean): Promise<void> {
  const next = isOwn ? await read($, settings) : await standard($)
  await update($, chat, () => (isOwn ? next : null), { lasts: 'transcript' })
  if (isOwn) return
  await update($, settings, () => next)
  await show($, next)
}

/** Takes this chat's look as the default, for new chats and those that follow it. */
async function makeStandard($: EngineInterface): Promise<void> {
  await $.store.set(STORE_KEY, await read($, settings))
  await update($, chat, () => null, { lasts: 'transcript' })
}

/** Takes over what another chat made the default. */
async function follow($: EngineInterface): Promise<void> {
  if (await read($, chat)) return
  const now = await read($, settings)
  const next = await standard($)
  if (JSON.stringify(next) === JSON.stringify(now)) return
  const list = await readAlbum($)
  await update($, album, () => list)
  await update($, settings, () => next)
  if (next.look !== 'aus' || now.look !== 'aus') await show($, next)
}

/** Adds a picture and puts it behind the chat; answers what to tell the person. */
async function bring($: EngineInterface, path: string): Promise<string> {
  const got = await addPicture($, path)
  if ('why' in got) return got.why
  const list = await readAlbum($)
  await update($, album, () => list)
  await change($, { look: 'eigenes', picture: got.picture.id })
  return `«${got.picture.name}» liegt jetzt hinter dem Chat.`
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

const isLook = (word: string) => word === 'aus' || Object.hasOwn(LOOKS, word)
let ticker: { cancel?: () => void } | undefined

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'kulisse', description: 'Kulisse, Krabbe und Farben der Desktop-App einstellen' })
    await readClock($).catch(() => undefined)
    await recall($).catch(() => undefined)
    const list = await readAlbum($)
    await update($, album, () => list)
    // A look of the chat's own came back with it, ahead of this event.
    const own = await read($, chat)
    const saved = own ? restore(own) : await standard($)
    await update($, settings, () => saved)
    if (saved.look !== 'aus') await show($, saved)
    ticker ??= $.clock.every(SYNC_MS, () => void follow($).catch(() => undefined))
    return next(e)
  })

  on('command.run', { command: 'kulisse' }, async ($, e) => {
    const text = (e.args ?? '').trim()
    const words = text.toLowerCase().split(/\s+/)
    const now = await read($, settings)
    if (words[0] === 'bild' && words[1]) return { text: await bring($, text.slice(4)) }
    if (text.toLowerCase() === 'standard') {
      await setOwn($, false)
      return { text: 'Dieser Chat zeigt wieder die Standard-Kulisse.' }
    }
    if ((words[0] === 'mit' || words[0] === 'ohne') && words[1] === 'krabbe' && now.look !== 'aus') {
      await change($, { crabs: { ...now.crabs, [now.look]: words[0] === 'mit' } })
      return { text: `«${LOOKS[now.look as LookId].label}» ${words[0]} Krabbe.` }
    }
    const word = words[0] ?? ''
    if (isLook(word) && (words.length === 1 || words[1] === 'chat')) {
      if (words[1] === 'chat') await setOwn($, true)
      await change($, { look: word })
      const where = (await read($, chat)) ? 'nur in diesem Chat' : 'für alle Chats'
      return { text: word === 'aus' ? `Kulisse ausgeschaltet, ${where}.` : `Kulisse «${LOOKS[word as LookId].label}» eingestellt, ${where}.` }
    }
    const given = crabOf(text)
    if (given) {
      await change($, wear(given, now))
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
    const isBusy = hasCrab(s) ? await read($, busy) : false
    const photo = s.look === 'eigenes' ? (await bodyOf($, s.picture))?.big : undefined
    return <Svg source={scene(pictureOf(s, await read($, day), isBusy, await read($, shared), await read($, dressed), photo))} alt={`Kulisse ${LOOKS[s.look as LookId].label}`} isInteractive />
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const elements = $.ui.resolve(e)
    const { Box, Text, Button, Select, Input } = elements
    const s = await read($, settings)
    const [local, loved, task] = await Promise.all([read($, day), read($, shared), read($, dressed)])
    // At work, as the scene stands most of the time one looks at it.
    const [own, pictures] = await Promise.all([read($, chat), read($, album)])
    const shown = pictureIn(s, pictures)
    const photo = shown ? (await bodyOf($, shown.id))?.small : undefined
    const picture = s.look === 'aus' ? undefined : pictureOf(s, local, true, loved, task, photo)
    const isWithCrab = hasCrab(s)
    const costume = costumeOf(s)
    const say = (text: string) => $.ui.toast(text)
    const outfit = outfitOf(s, local, loved, task)
    const mine: Crab | undefined = outfit && { pose: s.crab === 'fest' && s.pose !== 'szene' ? (s.pose as Pose) : 'denken', outfit }
    const code = mine ? codeOf(mine) : ''
    const width = Math.max(240, Math.min(640, (e.props.bodyColumns ?? 60) * 7))
    const looks = Object.keys(LOOKS).filter(id => id !== 'eigenes' || pictures.length > 0)
    const turn = (by: number) => {
      const at = looks.indexOf(s.look)
      return void change($, { look: looks[(at < 0 ? 0 : at + by + looks.length) % looks.length] as string })
    }
    return (
      <Box flexDirection="column" gap={1}>
        <Text dimColor>{own ? 'Diese Kulisse gilt nur in diesem Chat.' : 'Diese Kulisse ist dein Standard: für alle Chats und jeden neuen.'}</Text>
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          {!own && <Button key="nur-chat" onPress={() => void setOwn($, true)}>Nur diesen Chat ändern</Button>}
          {own && <Button key="als-standard" variant="primary" onPress={() => void makeStandard($).then(() => say('Das ist jetzt dein Standard für alle Chats.'), () => say('Speichern hat nicht geklappt.'))}>Als Standard für alle</Button>}
          {own && <Button key="zum-standard" onPress={() => void setOwn($, false)}>Zurück zum Standard</Button>}
        </Box>
        {picture && 'Svg' in elements && <elements.Svg source={preview(s, picture, shown)} alt={`Vorschau der Kulisse ${LOOKS[picture.look].label}`} width={width} height={Math.round(width * 0.625)} isInteractive />}
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          <Button key="zurueck" onPress={() => turn(-1)}>Vorherige</Button>
          <Button key="weiter" onPress={() => turn(1)}>Nächste</Button>
          {picture && <Button key="krabbe" onPress={() => void change($, { crabs: { ...s.crabs, [s.look]: !isWithCrab } })}>{isWithCrab ? 'Ohne Krabbe' : 'Mit Krabbe'}</Button>}
        </Box>
        <Select key="look" label="Szene" options={LOOK_OPTIONS} value={s.look} onSelect={v => void change($, { look: v })} />
        <Text dimColor>{s.look === 'aus' ? 'Es gilt die Standard-Ansicht der App.' : LOOKS[s.look as LookId].note}</Text>
        {s.look === 'eigenes' && (
          <Box flexDirection="column" gap={1}>
            {pictures.length > 0 && (
              <Box flexDirection="row" flexWrap="wrap" gap={1}>
                {pictures.map(p => (
                  <Box key={p.id} flexDirection="column">
                    <Button key={`bild:${p.id}`} plain label={p.name} onPress={() => void change($, { picture: p.id })}>
                      {'Svg' in elements ? <elements.Svg source={scene({ look: 'eigenes', motion: false, isBusy: false, photo: p.thumb })} alt={p.name} width={96} height={60} /> : <Text>{p.name}</Text>}
                    </Button>
                    <Text dimColor>{p.id === s.picture ? `${p.name} (aktiv)` : p.name}</Text>
                    <Button key={`bildweg:${p.id}`} plain dimColor label="Entfernen" onPress={() => void dropPicture($, p.id).then(async () => {
                      const list = await readAlbum($)
                      await update($, album, () => list)
                      if (p.id === s.picture) await change($, { picture: list[0]?.id ?? '' })
                    })} />
                  </Box>
                ))}
              </Box>
            )}
            {pictures.length < MAX_PICTURES && (
              <Button key="bild" variant="primary" onPress={() => void askForFile($).then(async path => { if (path) await say(await bring($, path)) }, () => say('Die Dateiauswahl liess sich nicht öffnen. Füge unten den Pfad ein.'))}>Bild auswählen …</Button>
            )}
            {pictures.length < MAX_PICTURES && <Input key="bildpfad" label="Oder Pfad einfügen" placeholder="~/Pictures/see.jpg" submitLabel="übernehmen" onSubmit={v => void bring($, v).then(say)} />}
            {pictures.length > 0 && <Select key="weich" label="Zeichnung" options={[{ value: 'pixel', label: 'Pixel, scharf' }, { value: 'weich', label: 'Weich, eher wie ein Foto' }]} value={s.isSoft ? 'weich' : 'pixel'} onSelect={v => void change($, { isSoft: v === 'weich' })} />}
          </Box>
        )}
        <Select key="glass" label="Schleier hinter dem Text" options={options(GLASS)} value={s.glass} onSelect={v => void change($, { glass: v })} />
        <Select key="accent" label="Akzentfarbe" options={options(ACCENTS)} value={s.accent} onSelect={v => void change($, { accent: v })} />
        <Text bold>Krabbe</Text>
        {!isWithCrab && <Text dimColor>In dieser Szene ist keine Krabbe. «Mit Krabbe» oben holt sie dazu.</Text>}
        {isWithCrab && costume && <Text dimColor>{`Hier trägt sie: ${costume.label}.`}</Text>}
        {isWithCrab && <Select key="crab" label="Kleidung" options={CRAB_OPTIONS} value={s.crab} onSelect={v => void change($, { crab: v as KulissenSettings['crab'] })} />}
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
            if (given) void change($, wear(given, s))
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
                  <Button key={`trag:${f}`} plain label={`${HATS[one.outfit.hat].label}, ${POSES[one.pose]}`} onPress={() => void change($, wear(one, s))}>
                    {'Svg' in elements ? <elements.Svg source={figure(one.pose, one.outfit, false)} alt={HATS[one.outfit.hat].label} width={80} height={64} /> : <Text>{HATS[one.outfit.hat].label}</Text>}
                  </Button>
                  <Button key={`weg:${f}`} plain dimColor label="Entfernen" onPress={() => void change($, { favorites: s.favorites.filter(x => x !== f) })} />
                </Box>
              )
            })}
          </Box>
        )}
        {isWithCrab && s.crab === 'fest' && <Select key="pose" label="Pose" options={POSE_OPTIONS} value={s.pose} onSelect={v => void change($, { pose: v })} />}
        {isWithCrab && s.crab === 'fest' && <Select key="hat" label="Hut" options={options(HATS)} value={s.hat} onSelect={v => void change($, { hat: v })} />}
        {isWithCrab && s.crab === 'fest' && <Select key="face" label="Gesicht" options={options(FACES)} value={s.face} onSelect={v => void change($, { face: v })} />}
        {isWithCrab && s.crab === 'fest' && <Select key="sky" label="Wetter" options={options(SKIES)} value={s.sky} onSelect={v => void change($, { sky: v })} />}
        {isWithCrab && (
          <Select
            key="color"
            label="Farbe"
            options={s.color.startsWith('#') ? [...COLOR_OPTIONS, { value: s.color, label: `Eigene (${s.color})` }] : COLOR_OPTIONS}
            value={s.color}
            onSelect={v => void change($, { color: v })}
          />
        )}
        {isWithCrab && (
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
          <Button key="reset" dimColor onPress={() => void change($, { ...START, favorites: s.favorites, picture: s.picture })}>Zurücksetzen</Button>
        </Box>
      </Box>
    )
  })
}

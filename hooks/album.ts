import type { EngineInterface } from 'claude-code'

import type { Picture } from '../types'
import { drawing, readBitmap } from './picture'

export const MAX_PICTURES = 6
const LIST = 'bilder'
// The engine has it; the types this folder is checked with do not name it yet.
const { fromBase64 } = Uint8Array as unknown as { fromBase64?: (text: string) => Uint8Array }
const bytesOf = (text: string) => (fromBase64 ? fromBase64.call(Uint8Array, text) : Uint8Array.from(atob(text), c => c.charCodeAt(0)))
type Body = { big: string; small: string }
const bodyKey = (id: string) => `bild:${id}`

// The drawings are long, so each is read from the store once and kept here.
const held = new Map<string, Body>()

export async function readAlbum($: EngineInterface): Promise<Picture[]> {
  const list = await $.store.get(LIST).catch(() => undefined)
  if (!Array.isArray(list)) return []
  // A picture that another chat removed is not drawn from memory any longer.
  for (const id of [...held.keys()]) if (!list.some(p => p?.id === id)) held.delete(id)
  return list.filter((p): p is Picture => typeof p === 'object' && p !== null && typeof p.id === 'string' && typeof p.name === 'string' && /^#[0-9a-f]{6}$/.test(p.mean) && typeof p.isDark === 'boolean' && typeof p.thumb === 'string')
}

export async function bodyOf($: EngineInterface, id: string): Promise<Body | undefined> {
  const known = held.get(id)
  if (known || !id) return known
  const body = (await $.store.get(bodyKey(id)).catch(() => undefined)) as Body | undefined
  if (typeof body?.big !== 'string' || typeof body.small !== 'string') return undefined
  held.set(id, body)
  return body
}

/** A path as people paste it: in quotes, as a file link, with escaped blanks or a tilde. */
export function pathFrom(text: string, home: string): string {
  let path = text.trim().replace(/^(['"])(.*)\1$/, '$2')
  if (path.startsWith('file://')) {
    path = path.slice(7)
    try { path = decodeURIComponent(path) } catch { /* A stray percent sign: taken as it stands. */ }
  } else path = path.replace(/\\(.)/g, '$1')
  return path.startsWith('~/') ? `${home}${path.slice(1)}` : path
}

/** Lets the person pick a picture in the Mac's own dialog; undefined when they cancel. */
export async function askForFile($: EngineInterface): Promise<string | undefined> {
  const script = ['tell current application to activate', 'POSIX path of (choose file with prompt "Welches Bild soll hinter den Chat?" of type {"public.image"})']
  const { exitCode, stdout, stderr } = await $.process.run(['/usr/bin/osascript', ...script.flatMap(line => ['-e', line])], { timeoutMs: 600_000 })
  if (exitCode === 0) return stdout.trim() || undefined
  if (stderr.includes('-128')) return undefined
  throw new Error('no dialog')
}

/** Redraws the picture at `path` and keeps the drawing. The file itself is only read. */
export async function addPicture($: EngineInterface, text: string): Promise<{ picture: Picture } | { why: string }> {
  const home = (await $.env.get('HOME').catch(() => undefined)) ?? ''
  const path = pathFrom(text, home)
  if (!path.startsWith('/') || !(await $.fs.exists(path).catch(() => false))) return { why: 'Dieses Bild finde ich nicht. Der Pfad muss vollständig sein, zum Beispiel ~/Pictures/see.jpg.' }
  const list = await readAlbum($)
  if (list.length >= MAX_PICTURES) return { why: `Es haben ${MAX_PICTURES} Bilder Platz. Entferne zuerst eines.` }
  const id = (await $.clock.now()).toString(36)
  const folder = (await $.env.get('CLAUDE_CONFIG_DIR').catch(() => undefined)) || `${home}/.claude`
  const passing = `${folder}/krabben/kulissen-${id}.bmp`
  try {
    // Writing first makes the folder that sips needs.
    await $.fs.write(passing, '')
    const done = await $.process.run(['/usr/bin/sips', '-s', 'format', 'bmp', '-Z', '480', path, '--out', passing], { timeoutMs: 60_000 })
    const raster = done.exitCode === 0 ? readBitmap(bytesOf((await $.fs.read(passing, { as: 'bytes' })).base64)) : undefined
    if (!raster) return { why: 'Dieses Bild kann ich nicht lesen. Es gehen zum Beispiel JPG, PNG und HEIC.' }
    const { big, small, thumb, mean, isDark } = drawing(raster)
    const name = (path.split('/').pop() ?? '').replace(/\.[^.]*$/, '').slice(0, 40) || 'Bild'
    const picture: Picture = { id, name, mean, isDark, thumb }
    await $.store.set(bodyKey(id), { big, small })
    held.set(id, { big, small })
    await $.store.set(LIST, [...(await readAlbum($)), picture])
    return { picture }
  } catch {
    return { why: 'Das Bild liess sich nicht umwandeln. Das geht nur auf einem Mac.' }
  } finally {
    await $.fs.remove(passing).catch(() => undefined)
  }
}

export async function dropPicture($: EngineInterface, id: string): Promise<void> {
  await $.store.set(LIST, (await readAlbum($)).filter(p => p.id !== id))
  await $.store.delete(bodyKey(id))
  held.delete(id)
}

import type { KulissenSettings, Picture } from '../types'
import { lookOf, veilOf } from './looks'
import { scene } from './scenes'
import type { LookId, SceneSettings } from './scenes'

// The words' column of a wide window, in units of the scene.
const LEFT = 121
const WIDTH = 244
// One unit of the scene is about four points in such a window, and a blur shrinks with it.
const POINTS = 4

const open = (svg: string, at: string) => svg.replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice"', `<svg ${at}`)

/** The scene as a window shows it: the picture, the veiled column over it, and a few lines standing in for a chat. */
export function preview(s: KulissenSettings, picture: SceneSettings, own?: Picture): string {
  const look = lookOf(s.look as LookId, own)
  const { opacity, blur } = veilOf(s.look as LookId, s.glass, own)
  const dark = look.dark ?? look.light
  const light = look.light ?? look.dark
  const paint = (t: typeof dark) => `.veil{fill:${t?.['surface-0']};opacity:${opacity}}.line{fill:${t?.['text-primary']}}.soft{fill:${t?.['text-muted']}}.field{fill:${t?.['surface-2']};stroke:${t?.['text-muted']};stroke-width:.5}`
  // Bars as wide as words, so the eye can judge how well text stands on the scene.
  const words = (y: number, lengths: number[], cls: string) => {
    let x = LEFT + 14
    return lengths.map(w => {
      const bar = `<rect x="${x}" y="${y}" width="${w}" height="3.4" rx="1" class="${cls}"/>`
      x += w + 4
      return bar
    }).join('')
  }
  const chat =
    words(30, [22, 9, 34, 18, 26, 12, 30], 'line') + words(39, [14, 28, 10, 22, 36], 'line') + words(58, [30, 12, 24], 'soft') +
    `<rect x="${LEFT + WIDTH - 74}" y="74" width="60" height="18" rx="5" class="field"/><rect x="${LEFT + WIDTH - 66}" y="81" width="44" height="3.4" rx="1" class="line"/>` +
    words(108, [26, 16, 8, 30, 20, 34], 'line') + words(117, [18, 32, 12, 26, 14, 22], 'line') + words(126, [24, 10, 20], 'line') + words(145, [20, 34, 12], 'soft') + words(164, [12, 30, 22, 16, 28], 'line') + words(173, [34, 14, 26], 'line') +
    `<rect x="${LEFT + 6}" y="250" width="${WIDTH - 12}" height="34" rx="6" class="field"/>` + words(262, [28, 14, 22], 'soft')
  // The blurred copy stands still, by a rule of its own so that the moving picture beside it keeps going.
  const copy = blur > 0 ? open(scene({ ...picture, motion: true }), 'x="0" y="0" width="480" height="300" viewBox="0 0 480 300"') : ''
  const still = copy && `<svg x="${LEFT}" y="0" width="${WIDTH}" height="300" viewBox="${LEFT} 0 ${WIDTH} 300" overflow="hidden"><g class="still" style="filter:blur(${blur / POINTS}px)">${copy}</g></svg>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300"><style>.still *{animation:none!important}${paint(light)}@media (prefers-color-scheme:dark){${paint(dark)}}</style>${open(scene(picture), 'x="0" y="0" width="480" height="300" viewBox="0 0 480 300"')}${still}<rect x="${LEFT}" y="0" width="${WIDTH}" height="300" class="veil"/>${chat}</svg>`
}

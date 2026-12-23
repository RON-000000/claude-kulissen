import type { FaceId, HatId } from './figure'
import type { LookId } from './scenes'

/** Gear is drawn over the crab in the scene alone: a hat of its own would be unknown to the crab codes of the other mods. */
export type Gear = 'raumanzug' | 'taucher' | 'marshmallow'
export type Costume = { label: string; hat: HatId; face: FaceId; gear?: Gear }

export const COSTUMES: Partial<Record<LookId, Costume>> = {
  weltall: { label: 'Raumanzug', hat: 'keiner', face: 'keins', gear: 'raumanzug' },
  polarlicht: { label: 'Mütze und Schal, mit Marshmallow am Feuer', hat: 'pudelmuetze', face: 'schal', gear: 'marshmallow' },
  unterwasser: { label: 'Taucherbrille und Schnorchel', hat: 'keiner', face: 'keins', gear: 'taucher' },
  bergsee: { label: 'Strohhut', hat: 'strohhut', face: 'keins' },
  herbstwald: { label: 'Herbstblatt und Schal', hat: 'blatt', face: 'schal' },
}

const r = (x: number, y: number, w: number, h: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${more}/>`
const LEGS = [4, 6, 9, 11]

/** What moves with the shell, and what stands on the ground. */
export function gearArt(gear: Gear | undefined, isBusy: boolean): { shell: string; feet: string } {
  if (gear === 'raumanzug') {
    const suit = r(4, 9.25, 8, 1.75, '#f1f4fa') + r(4, 10.5, 8, 0.5, '#c3cad9') + r(3, 7, 1, 2, '#f1f4fa') + r(12, 7, 1, 2, '#f1f4fa') + r(6.5, 9.75, 3, 0.75, '#8d97ad') + r(6.75, 9.9, 0.5, 0.5, '#e0533f') + r(8.75, 9.9, 0.5, 0.5, '#62c4cf')
    const glass = r(3.5, 3.5, 9, 5.25, '#bfe6f5', ' opacity=".26"')
    const rim = r(4, 3, 8, 0.5, '#f1f4fa') + r(3.5, 3.5, 0.5, 0.5, '#f1f4fa') + r(12, 3.5, 0.5, 0.5, '#f1f4fa') + r(3, 4, 0.5, 4.75, '#f1f4fa') + r(12.5, 4, 0.5, 4.75, '#d5dbe8') + r(3, 8.75, 10, 0.75, '#c3cad9')
    const shine = r(4.25, 4, 2, 0.5, '#fff', ' opacity=".85"') + r(4.25, 4.5, 0.5, 1, '#fff', ' opacity=".85"')
    const antenna = r(10.75, 1.25, 0.5, 1.75, '#c3cad9') + `<g class="glow">${r(10.5, 0.5, 1, 0.75, '#e0533f')}</g>`
    return { shell: suit + glass + rim + shine + antenna, feet: LEGS.map(x => r(x, 11, 1, 1.25, '#f1f4fa') + r(x - 0.25, 12.25, 1.5, 0.75, '#8d97ad')).join('') }
  }
  if (gear === 'taucher') {
    const mask = r(4.25, 5.25, 7.5, 0.5, '#2b3445') + r(4.25, 8, 7.5, 0.5, '#2b3445') + r(3.75, 5.75, 0.5, 2.25, '#2b3445') + r(11.75, 5.75, 0.5, 2.25, '#2b3445') + r(4.25, 5.75, 7.5, 2.25, '#c9f0fa', ' opacity=".35"') + r(4.75, 5.9, 1.5, 0.4, '#fff', ' opacity=".8"')
    const snorkel = r(12.5, 2.5, 0.75, 6.25, '#e8893c') + r(12.5, 2, 0.75, 0.75, '#f7f3ea') + r(9.5, 8.75, 3.75, 0.6, '#e8893c')
    const bubbles = `<g class="tw0">${r(13.25, 0.5, 0.75, 0.75, '#d5f1f8')}</g><g class="tw1">${r(14.5, -1, 0.9, 0.9, '#d5f1f8')}</g><g class="tw2">${r(13, -2.25, 0.6, 0.6, '#d5f1f8')}</g>`
    return { shell: mask + snorkel + bubbles, feet: '' }
  }
  // Over the fire while Claude rests; at work the claw is taken.
  if (gear === 'marshmallow' && !isBusy) return { shell: r(13.5, 7.5, 4, 0.4, '#8b6a4a') + r(17, 7, 1.75, 1.4, '#fbf7ef') + r(17, 8.1, 1.75, 0.5, '#d9a05c'), feet: '' }
  return { shell: '', feet: '' }
}

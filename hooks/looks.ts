import type { ThemeSetArgs } from 'claude-code'

import type { KulissenSettings, Picture } from '../types'
import { makeColors } from './make-colors.js'
import { extremes, luminance } from './picture'
import type { LookId } from './scenes'

type Anchors = { 'surface-0': string; 'text-primary': string } & Record<'surface-1' | 'surface-2' | 'surface-3' | 'text-secondary' | 'text-muted', string>
type Look = { label: string; note: string; accent: string; light?: Anchors; dark?: Anchors; hasCrab: boolean }

const tones = (s0: string, s1: string, s2: string, s3: string, t1: string, t2: string, t3: string): Anchors => ({
  'surface-0': s0, 'surface-1': s1, 'surface-2': s2, 'surface-3': s3, 'text-primary': t1, 'text-secondary': t2, 'text-muted': t3,
})

export const LOOKS: Record<LookId, Look> = {
  nachtschicht: { label: 'Nachtschicht', note: 'Regen, Stadtlichter, Schreibtischlampe. Nur dunkel.', accent: '#e0925a', dark: tones('#171528', '#1d1a30', '#232038', '#28253e', '#f3ead9', '#d8cec0', '#bab0ad'), hasCrab: true },
  winter: { label: 'Winter', note: 'Schneefall, Tannenbaum, Geschenke. Nur dunkel.', accent: '#d9665c', dark: tones('#122036', '#17273f', '#1c2e48', '#21344f', '#f3f7fa', '#d2dee7', '#b0c2d0'), hasCrab: true },
  pixelwelt: {
    label: 'Pixel-Welt', note: 'Hügel und Wolken, hell bei Tag, dunkel bei Nacht.', accent: '#3f8f4f',
    light: tones('#e3eee4', '#ecf4ec', '#f6faf5', '#f6faf5', '#16231a', '#34443a', '#38493e'), dark: tones('#151d26', '#1a242d', '#202b34', '#25313a', '#e9f1ea', '#c9d7cd', '#a8b9ae'), hasCrab: true,
  },
  werkstatt: {
    label: 'Werkstatt', note: 'Konstruktionsplan mit Raster und Zahnrädern. Hell und dunkel.', accent: '#3f78a8',
    light: tones('#e4ebf0', '#ecf1f5', '#f6f9fb', '#f6f9fb', '#14212b', '#33444f', '#485a68'), dark: tones('#10283d', '#143047', '#193750', '#1d3d58', '#edf5fb', '#c9dbe9', '#a9c1d3'), hasCrab: true,
  },
  bergsee: {
    label: 'Bergsee', note: 'Alpen, Hütte, Segelboot. Hell und dunkel.', accent: '#3b87a6',
    light: tones('#e2eef4', '#ecf4f8', '#f7fafc', '#f7fafc', '#12222b', '#314650', '#374d57'), dark: tones('#141d33', '#19243c', '#1e2b45', '#23314d', '#eef3fa', '#ccd7e6', '#a9b8cd'), hasCrab: false,
  },
  polarlicht: { label: 'Polarlicht', note: 'Nordlicht über Tannen, Zelt und Feuer. Nur dunkel.', accent: '#4fb58a', dark: tones('#0d1830', '#121f39', '#172641', '#1c2c49', '#ecf5f4', '#c8d8dc', '#a4b8c1'), hasCrab: false },
  weltall: { label: 'Weltall', note: 'Sterne, Ringplanet, Rakete. Nur dunkel.', accent: '#d98a55', dark: tones('#101226', '#15182e', '#1b1e37', '#20243f', '#f0f1f8', '#cfd2e2', '#acb0c7'), hasCrab: false },
  unterwasser: { label: 'Unterwasser', note: 'Fische, Seegras, Schatztruhe. Nur dunkel.', accent: '#e0a24e', dark: tones('#0d2f46', '#113850', '#16405a', '#1a4762', '#eef8fa', '#c8dfe6', '#a5c4cf'), hasCrab: false },
  herbstwald: {
    label: 'Herbstwald', note: 'Fallende Blätter, Pilze, ein Fuchs. Hell und dunkel.', accent: '#c0602f',
    light: tones('#f0e4cf', '#f5ecdb', '#fbf6eb', '#fbf6eb', '#2a1c12', '#4c3a2c', '#503e2f'), dark: tones('#211a1f', '#282026', '#30272d', '#372d33', '#f6ebdf', '#dccdbe', '#bdac9d'), hasCrab: false,
  },
  ruhe: {
    label: 'Ruhe', note: 'Feine Flächen, fast keine Bewegung. Hell und dunkel.', accent: '#4c7a6d',
    light: tones('#eceee8', '#f2f4ef', '#f9faf7', '#f9faf7', '#1a201a', '#3c443c', '#525b52'), dark: tones('#171c1b', '#1c2221', '#222928', '#272e2d', '#eaeeea', '#cad2cd', '#a9b3ad'), hasCrab: false,
  },
  eigenes: { label: 'Eigenes Bild', note: 'Dein Bild, als Pixelbild nachgezeichnet. Die Farben der App richten sich danach.', accent: '#d98a55', dark: tones('#171a23', '#1c202a', '#222631', '#282d39', '#f1f1f4', '#cfd1d9', '#acafba'), hasCrab: false },
}

const mix = (a: string, b: string, part: number) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - part) + parseInt(b.slice(i, i + 2), 16) * part).toString(16).padStart(2, '0')).join('')}`

/** The look to paint: a picture of one's own brings its tint, and decides between dark and light. */
export function lookOf(look: LookId, picture?: Picture): Look {
  const def = LOOKS[look]
  if (look !== 'eigenes' || !picture) return def
  const { label, note, hasCrab } = def
  const tint = (c: string) => mix(c, picture.mean, 0.14)
  return picture.isDark
    ? { label, note, hasCrab, accent: '#d98a55', dark: tones(tint('#0e1017'), tint('#13161e'), tint('#191c26'), tint('#1f232e'), '#f4f4f6', '#d6d8de', '#b9bcc6') }
    : { label, note, hasCrab, accent: '#b0563a', light: tones(tint('#f6f6f8'), tint('#fafafb'), tint('#ffffff'), tint('#ffffff'), '#15171c', '#34373f', '#484b54') }
}

export const ACCENTS: Record<string, { label: string; hex?: string }> = {
  kulisse: { label: 'Passend zur Kulisse' }, terrakotta: { label: 'Terrakotta', hex: '#d97757' }, blau: { label: 'Blau', hex: '#4a86c5' },
  gruen: { label: 'Grün', hex: '#4e9a5c' }, violett: { label: 'Violett', hex: '#8a6fd0' }, rosa: { label: 'Rosa', hex: '#cf6a94' },
}

// How much of the scene shows behind the words.
export const GLASS: Record<string, { label: string; opacity: number; blur: number }> = {
  offen: { label: 'Offen (kein Blur)', opacity: 0.3, blur: 0 }, leicht: { label: 'Leicht', opacity: 0.45, blur: 2 },
  weich: { label: 'Weich', opacity: 0.65, blur: 8 }, dicht: { label: 'Dicht', opacity: 0.86, blur: 20 },
}

const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** The veil of a level. A photo is busier than a scene, so it gets more of it, and as much as its brightest and darkest parts need. */
export function veilOf(look: LookId, glass: string, picture?: Picture): { opacity: number; blur: number } {
  const { opacity, blur } = GLASS[glass] ?? { opacity: 0.45, blur: 2 }
  if (look !== 'eigenes') return { opacity, blur }
  const ends = picture ? (extremes(picture.thumb) ?? []) : []
  const own = lookOf(look, picture)
  const { 'surface-0': veil, 'text-secondary': words } = (own.dark ?? own.light) as Anchors
  let percent = Math.min(90, Math.round(opacity * 100) + 18)
  while (percent < 90 && ends.some(c => contrast(words, mix(c, veil, percent / 100)) < 4.5)) percent += 1
  return { opacity: percent / 100, blur: blur + 3 }
}

export function lookColors(look: LookId, accent: string, picture?: Picture) {
  const def = lookOf(look, picture)
  return makeColors({
    label: def.label,
    roles: { accent: ACCENTS[accent]?.hex ?? def.accent, danger: '#c8443a', success: '#4f9a58', warning: '#c08a2a', pro: '#8a70c0' },
    ...(def.light ? { light: { gray: { anchors: def.light } } } : {}),
    ...(def.dark ? { dark: { gray: { anchors: def.dark } } } : {}),
    ...(def.light && def.dark ? {} : { only: def.light ? ('light' as const) : ('dark' as const) }),
  })
}

export function themeOf(look: LookId, s: KulissenSettings, picture?: Picture): ThemeSetArgs {
  return { colors: lookColors(look, s.accent, picture).theme, backdrop: { scene: look, glass: veilOf(look, s.glass, picture) } }
}

import type { ThemeSetArgs } from 'claude-code'

import type { KulissenSettings } from '../types'
import { makeColors } from './make-colors.js'
import type { LookId } from './scenes'

type Anchors = { 'surface-0': string; 'text-primary': string } & Record<'surface-1' | 'surface-2' | 'surface-3' | 'text-secondary' | 'text-muted', string>
type Look = { label: string; note: string; accent: string; light?: Anchors; dark?: Anchors; preset: Partial<KulissenSettings> }

const tones = (s0: string, s1: string, s2: string, s3: string, t1: string, t2: string, t3: string): Anchors => ({
  'surface-0': s0, 'surface-1': s1, 'surface-2': s2, 'surface-3': s3, 'text-primary': t1, 'text-secondary': t2, 'text-muted': t3,
})

export const LOOKS: Record<LookId, Look> = {
  nachtschicht: {
    label: 'Nachtschicht', note: 'Regen, Stadtlichter, Schreibtischlampe. Nur dunkel.', accent: '#e0925a',
    dark: tones('#171528', '#1d1a30', '#232038', '#28253e', '#f3ead9', '#d5cabb', '#b3a9a6'),
    preset: { crab: 'schere', hat: 'kopfhoerer', color: 'terrakotta' },
  },
  winter: {
    label: 'Winter', note: 'Schneefall, Tannenbaum, Geschenke. Nur dunkel.', accent: '#d9665c',
    dark: tones('#122036', '#17273f', '#1c2e48', '#21344f', '#f1f5f8', '#cddae4', '#a9bccb'),
    preset: { crab: 'klotz', hat: 'samichlaus', color: 'terrakotta' },
  },
  pixelwelt: {
    label: 'Pixel-Welt', note: 'Hügel und Wolken, hell bei Tag, dunkel bei Nacht.', accent: '#3f8f4f',
    light: tones('#e3eee4', '#ecf4ec', '#f6faf5', '#f6faf5', '#1c2a20', '#3c4d41', '#526356'),
    dark: tones('#151d26', '#1a242d', '#202b34', '#25313a', '#e9f1ea', '#c6d4ca', '#a2b3a8'),
    preset: { crab: 'rund', hat: 'keiner', color: 'terrakotta' },
  },
  ruhe: {
    label: 'Ruhe', note: 'Feine Flächen, fast keine Bewegung. Hell und dunkel.', accent: '#4c7a6d',
    light: tones('#eceee8', '#f2f4ef', '#f9faf7', '#f9faf7', '#20261f', '#434b43', '#586158'),
    dark: tones('#171c1b', '#1c2221', '#222928', '#272e2d', '#eaeeea', '#c7cfca', '#a3ada7'),
    preset: { crab: 'keine', hat: 'keiner' },
  },
  werkstatt: {
    label: 'Werkstatt', note: 'Konstruktionsplan mit Raster und Massen. Hell und dunkel.', accent: '#3f78a8',
    light: tones('#e4ebf0', '#ecf1f5', '#f6f9fb', '#f6f9fb', '#182631', '#384a58', '#4d606f'),
    dark: tones('#10283d', '#143047', '#193750', '#1d3d58', '#edf5fb', '#c6d9e8', '#a3bccf'),
    preset: { crab: 'klotz', hat: 'helm', color: 'gold' },
  },
}

export const ACCENTS: Record<KulissenSettings['accent'], { label: string; hex?: string }> = {
  kulisse: { label: 'Passend zur Kulisse' },
  terrakotta: { label: 'Terrakotta', hex: '#d97757' },
  blau: { label: 'Blau', hex: '#4a86c5' },
  gruen: { label: 'Grün', hex: '#4e9a5c' },
  violett: { label: 'Violett', hex: '#8a6fd0' },
  rosa: { label: 'Rosa', hex: '#cf6a94' },
}

export const GLASS: Record<KulissenSettings['glass'], { label: string; opacity: number; blur: number }> = {
  klar: { label: 'Klar', opacity: 0.55, blur: 10 },
  mittel: { label: 'Mittel', opacity: 0.72, blur: 16 },
  dicht: { label: 'Dicht', opacity: 0.88, blur: 24 },
}

export function lookColors(look: LookId, accent: KulissenSettings['accent']) {
  const def = LOOKS[look]
  return makeColors({
    label: def.label,
    roles: { accent: ACCENTS[accent].hex ?? def.accent, danger: '#c8443a', success: '#4f9a58', warning: '#c08a2a', pro: '#8a70c0' },
    ...(def.light ? { light: { gray: { anchors: def.light } } } : {}),
    ...(def.dark ? { dark: { gray: { anchors: def.dark } } } : {}),
    ...(def.light ? {} : { only: 'dark' as const }),
  })
}

export function themeOf(look: LookId, s: KulissenSettings): ThemeSetArgs {
  const { opacity, blur } = GLASS[s.glass]
  return { colors: lookColors(look, s.accent).theme, backdrop: { scene: look, glass: { opacity, blur } } }
}

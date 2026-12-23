export type KulissenSettings = {
  look: string
  crab: 'auto' | 'fest' | 'keine'
  pose: string
  hat: string
  face: string
  sky: string
  color: string
  accent: string
  glass: string
  motion: boolean
  favorites: string[]
}

declare module 'claude-code' {
  interface PluginState {
    kulissen: { settings: Shaped<KulissenSettings>; busy: boolean; day: number; favorite: string; dressed: string }
  }
}

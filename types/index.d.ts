export type KulissenSettings = {
  look: string
  crab: 'auto' | 'fest' | 'keine'
  hat: string
  face: string
  color: string
  accent: string
  glass: string
  motion: boolean
}

declare module 'claude-code' {
  interface PluginState {
    kulissen: { settings: Shaped<KulissenSettings>; busy: boolean; day: number }
  }
}

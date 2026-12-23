export type KulissenSettings = {
  look: 'nachtschicht' | 'winter' | 'pixelwelt' | 'ruhe' | 'werkstatt' | 'aus'
  crab: 'klotz' | 'schere' | 'rund' | 'keine'
  hat: 'keiner' | 'samichlaus' | 'kopfhoerer' | 'zauberer' | 'helm' | 'koch' | 'krone'
  color: 'terrakotta' | 'meer' | 'moos' | 'flieder' | 'gold'
  accent: 'kulisse' | 'terrakotta' | 'blau' | 'gruen' | 'violett' | 'rosa'
  glass: 'klar' | 'mittel' | 'dicht'
  motion: boolean
}

declare module 'claude-code' {
  interface PluginState {
    kulissen: { settings: Shaped<KulissenSettings>; busy: boolean }
  }
}

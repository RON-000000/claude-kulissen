export type KulissenSettings = {
  look: string
  /** How the crab dresses: for the scene, as the favorite, or by hand. */
  crab: 'szene' | 'auto' | 'fest'
  /** Scenes where the person chose for or against a crab. */
  crabs: Record<string, boolean>
  pose: string
  hat: string
  face: string
  sky: string
  color: string
  accent: string
  glass: string
  motion: boolean
  favorites: string[]
  /** The picture of one's own that shows, by its id. */
  picture: string
  isSoft: boolean
}

/** A picture of one's own; its drawing is kept apart. */
export type Picture = { id: string; name: string; mean: string; isDark: boolean; thumb: string }

declare module 'claude-code' {
  interface PluginState {
    kulissen: {
      settings: Shaped<KulissenSettings>
      /** The settings of this chat alone; null while it follows the default. */
      chat: KulissenSettings | null
      album: Picture[]
      busy: boolean
      day: number
      favorite: string
      dressed: string
    }
  }
}

/** FNV-1a, twice from two starts: short, steady, and it does not show the text. */
export function hashOf(text: string): string {
  return [0x811c9dc5, 0x01234567].map(start => {
    let h = start
    for (const c of text) h = Math.imul(h ^ (c.codePointAt(0) as number), 0x01000193) >>> 0
    return h.toString(36)
  }).join('')
}

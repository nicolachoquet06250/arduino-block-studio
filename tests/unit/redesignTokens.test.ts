import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
const css = readFileSync('app/assets/css/redesign.css', 'utf8')
describe('redesign Figma tokens', () => {
  it('expose les tokens light/dark valides', () => {
    for (const token of ['#00979d','#14b8a6','#0a0f1e','#0f172a','#64748b','#e2e8f0','#f6f8fb','#d97706','Inter','Fira Code']) expect(css).toContain(token)
  })
  it('declare les 11 couleurs de blocs', () => {
    expect(css.match(/--block-/g)).toHaveLength(11)
  })
})

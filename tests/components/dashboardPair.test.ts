import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function pairSize(name: string) {
  const png = readFileSync(`docs/redesign-paires/dashboard-${name}-light.png`)
  expect(png.toString('ascii', 1, 4)).toBe('PNG')
  return [png.readUInt32BE(16), png.readUInt32BE(20)]
}

describe('dashboard paire', () => {
  it('COMP-DASH3-01 paire dashboard desktop', () => {
    expect(pairSize('desktop')).toEqual([2904, 2446])
  })
  it('COMP-DASH3-02 paire dashboard mobile', () => {
    expect(pairSize('mobile')).toEqual([1854, 2446])
  })
  it('COMP-DASH3-03 paire abonnement', () => {
    expect(pairSize('abonnement')).toEqual([2904, 2193])
  })
  it('COMP-DASH3-04 recherche dashboard resserree', () => {
    const dash = readFileSync('app/pages/dashboard.vue', 'utf8')
    expect(dash).toContain('<DashboardSettingsSearch')
    const search = readFileSync('app/components/saas/DashboardSettingsSearch.vue', 'utf8')
    expect(search).toMatch(/\.field \.search input\s*\{[^}]*height: 51px/)
  })
})

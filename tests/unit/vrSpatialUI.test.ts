import { describe, expect, it } from 'vitest'
import { layoutPosition, layoutSize, SPATIAL_LAYOUT } from '../../vr/src/spatialLayout'
import { breakTextLines, shortenLine, textTextureMetrics } from '../../vr/src/textMetrics'

describe('ergonomie et typographie VR', () => {
  it('conserve le ratio physique des textes sur des panneaux très larges', () => {
    const wide = textTextureMetrics(3.38, 0.08, 44)
    // Historically 1024x128 was stretched over a 42:1 plane.
    expect(wide.pixelWidth / wide.pixelHeight).toBeCloseTo(3.38 / 0.08, 0)
    expect(wide.pixelWidth).toBeGreaterThan(3000)
    expect(wide.fontPixels).toBeGreaterThan(35)
    expect(wide.pixelWidth).toBeLessThanOrEqual(4096)
    expect(textTextureMetrics(0.22, 0.12).fontPixels).toBeGreaterThan(30)
  })

  it('gère les longues étiquettes sans déformation ni débordement', () => {
    const measure = (text: string) => text.length * 10
    const short = shortenLine('ArduinoBlock Studio', measure, 55)
    expect(short.endsWith('…')).toBe(true)
    expect(measure(short)).toBeLessThanOrEqual(55)
    expect(breakTextLines('Mon projet\nLED', measure, 110, 2, true)).toEqual(['Mon projet', 'LED'])
    const wrapped = breakTextLines('Création de programmes immersifs', measure, 80, 2, true)
    expect(wrapped).toHaveLength(2)
    expect(wrapped.every(line => measure(line) <= 80)).toBe(true)
  })

  it('rapproche les panneaux de la ligne de regard dans les deux scènes', () => {
    expect(SPATIAL_LAYOUT.home.distance).toBeLessThan(2)
    expect(SPATIAL_LAYOUT.workshop.distance).toBeLessThan(2.1)
    expect(layoutSize('home', 3.34, 0.38).width).toBeLessThan(2.4)
    expect(layoutSize('workshop', 3.65, 2.15).width).toBeLessThan(2.75)
    expect(layoutPosition('home', 0, 0.92, -1.96)).toMatchObject({
      x: 0, y: 1.53, z: -1.72,
    })
    expect(layoutPosition('workshop', 0, 0.76, -1.96)).toMatchObject({
      x: 0, y: 1.46, z: -1.94,
    })
  })
})

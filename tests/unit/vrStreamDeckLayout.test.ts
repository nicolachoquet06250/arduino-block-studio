import { describe, expect, it } from 'vitest'
import { streamDeckDeskPoint } from '../../vr/src/workshop/streamDeckLayout'

describe('alignement du Stream Deck à côté du clavier VR', () => {
  it('aligne sa profondeur sur le clavier, garde un espace à gauche et reste sur le bureau', () => {
    const desk = { min: { x: -1.625, z: -2.17 }, max: { x: 1.625, z: -0.67 } }
    const keyboard = { min: { x: -0.26, z: -1.16 }, max: { x: 0.42, z: -0.94 } }
    // The size includes the rotated 18-degree world-space footprint.
    const device = { width: 0.278, depth: 0.16 }
    const point = streamDeckDeskPoint(desk, device, keyboard)
    expect(point.x + device.width / 2).toBeCloseTo(keyboard.min.x - 0.055)
    expect(point.z).toBeCloseTo((keyboard.min.z + keyboard.max.z) / 2)
    expect(point.x).toBeLessThan(keyboard.min.x)
    expect(point.x - device.width / 2).toBeGreaterThan(desk.min.x)
    expect(point.z + device.depth / 2).toBeLessThan(desk.max.z)

    // Even when the keyboard is moved to a desk edge, don't let the device
    // hang beyond the desk. FBXs without named keyboards still get a stable row.
    const edge = streamDeckDeskPoint(desk, device, {
      min: { x: -1.59, z: -0.69 }, max: { x: -1.14, z: -0.57 },
    })
    expect(edge.x - device.width / 2).toBeGreaterThanOrEqual(desk.min.x + 0.035)
    expect(edge.z + device.depth / 2).toBeLessThanOrEqual(desk.max.z - 0.035)
    const fallback = streamDeckDeskPoint(desk, device)
    expect(fallback.x).toBeLessThan(0)
    expect(fallback.z).toBeGreaterThan((desk.min.z + desk.max.z) / 2)
  })
})

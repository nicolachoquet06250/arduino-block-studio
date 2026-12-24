import { describe, expect, it } from 'vitest'
import { createExample } from '../../shared/data/examples'
import { cycleField, editableFields, fieldLabel, flattenBlocks, paginateText, wiringSummary } from '../../vr/src/projection'

describe('projection VR du modèle ArduinoBlock Studio', () => {
  it('préserve l’ordre, les identifiants et les imbrications de Blink', () => {
    const source = createExample('blink')
    const projected = flattenBlocks(source)
    expect(projected[0]).toMatchObject({ id: 's1', depth: 0, key: 'setup', container: true })
    expect(projected[1]).toMatchObject({ id: 'p1', depth: 1, key: 'pin_mode' })
    expect(projected[2]).toMatchObject({ id: 'l1', depth: 0, key: 'loop' })
    expect(projected.map(block => block.id)).toEqual(['s1', 'p1', 'l1', 'd1', 't1', 'd2', 't2'])
  })

  it('fait défiler les choix et contraint les valeurs numériques', () => {
    const fields = editableFields('pin_mode')
    const mode = fields.find(field => field.name === 'mode')!
    const first = mode.options![0]!
    const last = mode.options![mode.options!.length - 1]!
    expect(cycleField(mode, first, -1)).toBe(last)
    const bounded = { name: 'angle', type: 'number' as const, min: 0, max: 180 }
    expect(cycleField(bounded, 180, 1)).toBe(180)
    expect(cycleField(bounded, 0, -1)).toBe(0)
    expect(cycleField({ name: 'text', type: 'text' }, 'hello', 1)).toBeNull()
  })

  it('pagine le C++ y compris les pages hors limite', () => {
    const value = Array.from({ length: 25 }, (_, index) => `ligne ${index}`).join('\n')
    expect(paginateText(value, 0, 12)).toMatchObject({ page: 0, pages: 3 })
    expect(paginateText(value, 100, 12)).toMatchObject({ page: 2, lines: ['ligne 24'] })
    expect(paginateText('', -5, 8).page).toBe(0)
  })

  it('formate les références complexes et les connecteurs sans modifier le modèle', () => {
    expect(fieldLabel({ kind: 'reference', symbol: 'variable', mode: 'use', name: 'vitesse' })).toBe('vitesse')
    const devices = [{ label: 'LED', pins: { SIG: 'D13', GND: 'GND' } }]
    expect(wiringSummary(devices)).toEqual(['LED: SIG→D13 · GND→GND'])
    expect(devices[0]!.pins.SIG).toBe('D13')
  })
})

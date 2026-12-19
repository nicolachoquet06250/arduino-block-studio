import { describe, expect, it } from 'vitest'
import { createExample } from '#shared/data/examples'
import { createWiringDevice, wiringDevicesFromBlocks } from '~/services/wiringEditor'
import { validateProjectWiring } from '~/services/wiringValidation'

describe('SPEC-64: cohérence blocs et câblage', () => {
  it.each(['blink', 'potentiometer', 'buzzer', 'matrix', 'serial', 'lcd_hello_world'] as const)(
    'génère un câblage compatible pour %s', example => {
      const blocks = createExample(example)
      const devices = wiringDevicesFromBlocks(blocks, [])
      expect(validateProjectWiring(blocks, devices).filter(issue => issue.severity === 'error')).toEqual([])
    },
  )

  it('détecte un composant manquant et une broche incorrecte', () => {
    const blocks = createExample('blink')
    expect(validateProjectWiring(blocks, []).some(issue => issue.severity === 'error')).toBe(true)
    const led = createWiringDevice('led', 'led-test', 0)
    led.pins.SIG = 'D5'
    const issues = validateProjectWiring(blocks, [led])
    expect(issues.some(issue => issue.message.includes('D13') && issue.message.includes('D5'))).toBe(true)
    led.pins.SIG = 'D13'
    expect(validateProjectWiring(blocks, [led]).filter(issue => issue.severity === 'error')).toEqual([])
  })
})

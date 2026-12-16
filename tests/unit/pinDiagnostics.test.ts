import { describe, expect, it } from 'vitest'
import { analyzePinResources, physicalPin } from '~/services/pinDiagnostics'
import { makeBuiltin } from '~/services/builtins'
import type { Block, BlockFields, BlockKey } from '#shared/types/blocks'

let sequence = 0
function b(key: BlockKey, fields: BlockFields = {}): Block {
  return { id:'pin-test-' + ++sequence, key, fields, parentId:null, children:[] }
}

describe('SPEC-60: conflits Arduino Uno', () => {
  it('tolère plusieurs écritures sur une même sortie et plusieurs lectures sur une même entrée', () => {
    const blocks=[b('digital_write',{pin:13}),b('digital_write',{pin:13}),b('digital_read',{pin:2}),b('digital_read',{pin:2})]
    expect(analyzePinResources(blocks)).toHaveLength(0)
  })
  it('signale un conflit entre servomoteur et GPIO sur D9', () => {
    const blocks=[b('servo_write',{pin:9}),b('digital_write',{pin:9})]
    const issues=analyzePinResources(blocks)
    expect(issues.some(i=>i.severity==='error' && i.pin==='D9' && i.blockIds.length===2)).toBe(true)
  })
  it('détecte les broches SPI réservées aux NeoPixel et aux autres transferts SPI', () => {
    const issues=analyzePinResources([b('neopixel_strip',{mode:'begin'}),b('spi_bus',{mode:'begin'})])
    expect(issues.some(i=>i.pin==='D11' && i.severity==='error')).toBe(true)
  })
  it('détecte les entrées analogiques incompatibles avec les broches réservées I²C', () => {
    const issues=analyzePinResources([b('lcd_i2c',{mode:'begin'}),b('analog_read',{pin:'A4'})])
    expect(issues.some(i=>i.pin==='A4' && i.severity==='error')).toBe(true)
  })
  it('refuse la même broche pour deux commandes différentes d’un même moteur', () => {
    const issues=analyzePinResources([b('dc_motor',{in1:7,in2:7,pwm:9})])
    expect(issues.some(i=>i.title==='Broches de périphérique identiques')).toBe(true)
  })
  it('inclut les lectures intégrées dans des expressions imbriquées', () => {
    const block=b('variable',{mode:'init',name:'capteur',dataType:'int',value:makeBuiltin('analog_read',{pin:'A4'})})
    const issues=analyzePinResources([b('i2c_bus',{mode:'begin'}),block])
    expect(issues.some(i=>i.pin==='A4' && i.blockIds.includes(block.id))).toBe(true)
  })
  it('avertit des conflits Timer1 Servo et PWM sans fausse panne pour les broches dynamiques', () => {
    const issues=analyzePinResources([
      b('servo_write',{pin:6}),b('analog_write',{pin:9,val:80}),
      b('digital_write',{pin:{kind:'reference',symbol:'variable',mode:'use',name:'p'}}),
    ])
    expect(issues.some(i=>i.title.includes('Timer') && i.severity==='warning')).toBe(true)
    expect(issues.some(i=>i.severity==='info' && i.title==='Broche non déterminable')).toBe(true)
    expect(physicalPin('A5')).toBe(19)
  })
})

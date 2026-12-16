import { describe, expect, it } from 'vitest'
import { createExample } from '#shared/data/examples'
import { generateArduinoCode, sanitizeIdentifier } from '~/services/arduinoCode'
import type { Block } from '#shared/types/blocks'

describe('Arduino code generator', () => {
  it('emits a minimal complete sketch', () => {
    const code = generateArduinoCode([])
    expect(code).toContain('#include <Arduino.h>')
    expect(code).toContain('void setup() {')
    expect(code).toContain('void loop() {')
  })
  it('preserves execution order and nesting in Blink', () => {
    const code = generateArduinoCode(createExample('blink'))
    expect(code).toContain('pinMode(13, OUTPUT);')
    expect(code).toContain('digitalWrite(13, HIGH);')
    expect(code).toContain('digitalWrite(13, LOW);')
    expect(code.indexOf('digitalWrite(13, HIGH)')).toBeLessThan(code.indexOf('digitalWrite(13, LOW)'))
    expect(code).toContain('delay(1000);')
  })
  it('includes Servo support with an attached instance for the correct pin', () => {
    const code = generateArduinoCode(createExample('buzzer'))
    expect(code).toContain('#include <Servo.h>')
    expect(code).toContain('Servo servoPin6;')
    expect(code).toContain('servoPin6.attach(6);')
    expect(code).toContain('servoPin6.write(45);')
  })
  it('creates matrix helper constants as top-level declarations', () => {
    const code = generateArduinoCode(createExample('matrix'))
    expect(code).toContain('#include <LedControl.h>')
    expect(code).toContain('LedControl lc = LedControl(12, 11, 10, 1);')
    expect(code).toContain('const byte matrix_Coeur_2[8]')
    expect(code).toContain('lc.setRow(0, row, matrix_Coeur_2[row]);')
    expect(code).toContain('lc.shutdown(0, false);')
  })
  it('uses unique identifiers for similarly named custom matrix blocks', () => {
    const make = (id: string): Block => ({ id, parentId: null, key: 'matrix_custom', children: [], fields: { name: 'étoile 1', grid: Array(64).fill(1) } })
    const code = generateArduinoCode([make('a'), make('b')])
    expect(code).toContain('const byte matrix_etoile_1_1[8]')
    expect(code).toContain('const byte matrix_etoile_1_2[8]')
  })
  it('translates dynamic {A0} labels to analogRead calls and escapes text', () => {
    const code = generateArduinoCode(createExample('serial'))
    expect(code).toContain('String(analogRead(A0))')
    const block: Block = { id: 'a', parentId: null, children: [], key: 'serial_print', fields: { msg: 'A "quoted" value\n' } }
    expect(generateArduinoCode([block])).toContain('Serial.println("A \\"quoted\\" value\\n");')
  })
  it('sanitizes C++ identifiers, including names starting with numbers', () => {
    expect(sanitizeIdentifier('1 étoile')).toBe('image_1_etoile')
    expect(sanitizeIdentifier('')).toBe('MonMotif')
  })
})

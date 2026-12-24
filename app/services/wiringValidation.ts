import type { Block, FieldValue } from '#shared/types/blocks'
import { physicalPin, pinLabel } from '~/services/pinDiagnostics'
import { wiringIssues, type WiringDevice, type WiringWarning, type WiringType } from '~/services/wiringEditor'

/** Diagnostic pédagogique statique : ne simule pas les courants ni l'exécution AVR. */
export function validateProjectWiring(blocks: readonly Block[], devices: readonly WiringDevice[]): WiringWarning[] {
  const issues = [...wiringIssues(devices)]
  const requirements = new Map<string, { type: WiringType; signal: string; pin: string; blockId: string }>()
  const requirePin = (type: WiringType, signal: string, pin: string, blockId: string) => {
    requirements.set(type + ':' + signal + ':' + pin, { type, signal, pin, blockId })
  }
  const scan = (tree: readonly Block[]) => {
    for (const block of tree) {
      const pin = (field: string) => {
        const resolved = physicalPin(block.fields[field])
        return resolved === null ? null : pinLabel(resolved)
      }
      const add = (type: WiringType, signal: string, field: string) => {
        const value = pin(field)
        if (value) requirePin(type, signal, value, block.id)
      }
      switch (block.key) {
        case 'digital_write': case 'analog_write': add('led', 'SIG', 'pin'); break
        case 'digital_read': case 'button_debounce': add('button', 'SIG', 'pin'); break
        case 'servo_write': add('servo', 'SIG', 'pin'); break
        case 'buzzer': add('buzzer', 'SIG', 'pin'); break
        case 'analog_read': add('potentiometer', 'OUT', 'pin'); break
        case 'ultrasonic_distance':
          add('ultrasonic', 'TRIG', 'trig')
          add('ultrasonic', 'ECHO', 'echo')
          break
        case 'lcd_i2c': requirePin('lcd', 'SDA', 'A4', block.id); requirePin('lcd', 'SCL', 'A5', block.id); break
        case 'matrix_draw': case 'matrix_custom':
          requirePin('matrix', 'DIN', 'D12', block.id)
          requirePin('matrix', 'CLK', 'D11', block.id)
          requirePin('matrix', 'CS', 'D10', block.id)
          break
      }
      // Also inspect builtins embedded in expression fields.
      const visit = (value: unknown): void => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return
        const obj = value as Record<string, unknown>
        if (obj.kind === 'builtin' && obj.args && typeof obj.args === 'object') {
          const args = obj.args as Record<string, unknown>
          if (obj.key === 'ultrasonic_distance') {
            for (const field of ['trig', 'echo']) {
              const signal = physicalPin(args[field] as FieldValue)
              if (signal !== null) requirePin('ultrasonic', field.toUpperCase(), pinLabel(signal), block.id)
            }
          }
          const input = physicalPin(args.pin as FieldValue)
          if (input !== null) {
            if (obj.key === 'analog_read') requirePin('potentiometer', 'OUT', pinLabel(input), block.id)
            if (obj.key === 'digital_read' || obj.key === 'button_debounce') requirePin('button', 'SIG', pinLabel(input), block.id)
          }
        }
        Object.values(obj).forEach(visit)
      }
      Object.values(block.fields).forEach(value => {
        visit(value)
        if (typeof value === 'string') {
          for (const [, analog] of value.matchAll(/\{A([0-5])\}/g))
            requirePin('potentiometer', 'OUT', 'A' + analog, block.id)
        }
      })
      scan(block.children)
    }
  }
  scan(blocks)
  for (const item of requirements.values()) {
    if (!devices.some(device => device.type === item.type && device.pins[item.signal] === item.pin)) {
      const alternative = devices.find(device => device.type === item.type)
      issues.push({
        id: 'missing-' + item.blockId + '-' + item.signal + '-' + item.pin,
        severity: 'error',
        requiredPin: item.pin,
        title: 'Câblage incompatible : ' + item.type,
        message: alternative
          ? 'Le programme attend ' + item.signal + ' sur ' + item.pin + ', mais le câblage enregistré utilise ' + (alternative.pins[item.signal] ?? 'une autre broche') + '. Corrige la connexion ou le bloc.'
          : 'Le programme attend un périphérique ' + item.type + ' relié sur ' + item.pin + '. Ajoute-le au câblage.',
        deviceIds: alternative ? [alternative.id] : [],
      })
    }
  }
  return issues
}

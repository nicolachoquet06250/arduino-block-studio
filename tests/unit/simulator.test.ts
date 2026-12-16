import { beforeEach, describe, expect, it } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useSimulatorStore } from '~/stores/simulator'
import type { Block, BlockKey, BlockFields } from '#shared/types/blocks'

function block(key: BlockKey, fields: BlockFields): Block { return { id: 'id', key, fields, parentId: null, children: [] } }
describe('simulator store', () => {
  beforeEach(() => setActivePinia(createPinia()))
  it('sets onboard and external LEDs', () => {
    const sim = useSimulatorStore()
    sim.execute(block('digital_write', { pin: 13, state: 'HIGH' }))
    sim.execute(block('digital_write', { pin: 9, state: 'HIGH' }))
    expect(sim.led13).toBe(true)
    expect(sim.led9).toBe(255)
    sim.execute(block('analog_write', { pin: 9, val: 127 }))
    expect(sim.led9).toBe(127)
  })
  it('renders a preset pattern and a custom grid', () => {
    const sim = useSimulatorStore()
    sim.execute(block('matrix_draw', { pattern: 'Coeur' }))
    expect(sim.matrix).toHaveLength(64)
    expect(sim.matrix.filter(v => v === 1).length).toBeGreaterThan(10)
    const grid = Array(64).fill(0); grid[1] = 1
    sim.execute(block('matrix_custom', { name: 'Pixel', grid }))
    expect(sim.matrixName).toBe('Pixel')
    expect(sim.matrix[1]).toBe(1)
  })
  it('replaces sensor placeholders in serial output', () => {
    const sim = useSimulatorStore()
    sim.potValue = 999
    sim.execute(block('serial_print', { msg: 'A0={A0}' }))
    expect(sim.serialLines.at(-1)).toBe('A0=999')
    sim.clearSerial()
    expect(sim.serialLines).toHaveLength(0)
  })
  it('resets transient state but preserves potentiometer input', () => {
    const sim = useSimulatorStore()
    sim.potValue = 400
    sim.execute(block('servo_write', { angle: 120 }))
    sim.reset()
    expect(sim.servoAngle).toBe(0)
    expect(sim.servoMoved).toBe(false)
    expect(sim.potValue).toBe(400)
  })
})

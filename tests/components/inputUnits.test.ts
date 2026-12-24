import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import BlockFields from '~/components/BlockFields.vue'
import { blockDefinitions } from '#shared/data/blocks'
import { makeBuiltin } from '~/services/builtins'
import { useWorkspaceStore } from '~/stores/workspace'

beforeEach(() => setActivePinia(createPinia()))

describe('physical units of numeric Arduino inputs', () => {
  it('UNIT-C01: measured fields show the correct unit immediately to the right of their control', () => {
    const workspace = useWorkspaceStore()
    const cases = [
      { key: 'delay', fields: [['ms', 'ms']] },
      { key: 'servo_write', fields: [['angle', '°']] },
      { key: 'buzzer', fields: [['frequency', 'Hz'], ['duration', 'ms']] },
      { key: 'serial_begin', fields: [['baud', 'bauds']] },
      { key: 'time_millis', fields: [['from', 'ms']], mode: 'elapsed' },
    ] as const
    for (const { key, fields, ...extra } of cases) {
      const id = workspace.addBlock(key, 'mode' in extra ? { mode: extra.mode } : {})!
      const view = mount(BlockFields, { props: { block: workspace.findBlock(id)! } })
      for (const [name, unit] of fields) {
        const suffix = view.find(`[data-field-unit="${name}"]`)
        expect(suffix.exists(), `${key}.${name}`).toBe(true)
        expect(suffix.text()).toBe(unit)
        const input = suffix.element.previousElementSibling
        expect(input?.matches('input[type="number"], select'), `${key}.${name} control order`).toBe(true)
        expect(suffix.attributes('aria-hidden')).toBe('true')
        expect(blockDefinitions[key].fields?.find(field => field.name === name)?.unit).toBe(unit)
      }
      view.unmount()
    }
  })

  it('UNIT-C02: units appear only for measured values and follow conditional modes', async () => {
    const workspace = useWorkspaceStore()
    for (const key of ['op_map', 'analog_write', 'for_loop', 'variable'] as const) {
      const id = workspace.addBlock(key)!
      const view = mount(BlockFields, { props: { block: workspace.findBlock(id)! } })
      expect(view.findAll('[data-field-unit]'), key).toHaveLength(0)
      view.unmount()
    }

    const id = workspace.addBlock('buzzer')!
    const buzzer = mount(BlockFields, { props: { block: workspace.findBlock(id)! } })
    await buzzer.find('select[aria-label="mode"]').setValue('stop')
    await nextTick()
    expect(buzzer.find('[data-field-unit="frequency"]').exists()).toBe(false)
    expect(buzzer.find('[data-field-unit="duration"]').exists()).toBe(false)
    await buzzer.find('select[aria-label="mode"]').setValue('continuous')
    await nextTick()
    expect(buzzer.find('[data-field-unit="frequency"]').text()).toBe('Hz')
    expect(buzzer.find('[data-field-unit="duration"]').exists()).toBe(false)
    await buzzer.find('select[aria-label="mode"]').setValue('timed')
    await nextTick()
    expect(buzzer.find('[data-field-unit="duration"]').text()).toBe('ms')
    buzzer.unmount()
  })

  it('UNIT-C03: units survive numeric edits and appear alongside nested expressions', async () => {
    const workspace = useWorkspaceStore()
    const delayId = workspace.addBlock('delay')!
    const delay = mount(BlockFields, { props: { block: workspace.findBlock(delayId)! } })
    await delay.find('input[type="number"][aria-label="ms"]').setValue('1250')
    expect(workspace.findBlock(delayId)?.fields.ms).toBe(1250)
    expect(delay.find('[data-field-unit="ms"]').text()).toBe('ms')

    expect(workspace.setBuiltinField(delayId, 'ms', [], makeBuiltin('time_millis', { mode: 'elapsed' }))).toBe(true)
    await nextTick()
    expect(delay.find('[data-builtin-expression]').exists()).toBe(true)
    // Outer delay input is in milliseconds; builtin "from" is too.
    const units = delay.findAll('[data-field-unit]')
    expect(units.map(item => [item.attributes('data-field-unit'), item.text()])).toEqual([
      ['from', 'ms'], ['ms', 'ms'],
    ])
    const nested = delay.find('[data-builtin-expression] [data-field-unit="from"]')
    expect(nested.element.previousElementSibling?.matches('span')).toBe(true)
    delay.unmount()
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import BlockFields from '@/components/BlockFields.vue'
import { useWorkspaceStore } from '@/stores/workspace'
import { makeBuiltin } from '@/services/builtins'

beforeEach(() => setActivePinia(createPinia()))

describe('visible captions for blocks with multiple inputs', () => {
  it('COMP-LABEL-01: names every field on multi-input blocks while keeping single-input blocks compact', () => {
    const store = useWorkspaceStore()
    const mapId = store.addBlock('op_map')!
    const map = mount(BlockFields, { props: { block: store.findBlock(mapId)! } })
    const labels = map.findAll('[data-input-caption]').map(item => [item.attributes('data-input-caption'), item.text()])
    expect(labels).toEqual([
      ['mode', 'Mode'], ['value', 'Valeur'], ['inMin', 'Min. entrée'],
      ['inMax', 'Max. entrée'], ['outMin', 'Min. sortie'], ['outMax', 'Max. sortie'],
    ])
    for (const field of map.findAll('[data-input-caption]')) {
      const slot = field.element.parentElement!
      expect(slot.querySelector('input, select')).not.toBeNull()
    }

    const forId = store.addBlock('for_loop')!
    const forBlock = mount(BlockFields, { props: { block: store.findBlock(forId)! } })
    expect(forBlock.findAll('[data-input-caption]').map(item => item.text())).toEqual([
      'Début', 'Limite (exclue)', 'Pas', 'Mode',
    ])
    const singleId = store.addBlock('delay')!
    const single = mount(BlockFields, { props: { block: store.findBlock(singleId)! } })
    expect(single.findAll('[data-input-caption]')).toHaveLength(0)
    map.unmount();forBlock.unmount();single.unmount()
  })

  it('COMP-LABEL-02: mode changes refresh captions for inputs that become visible or hidden', async () => {
    const store = useWorkspaceStore()
    const buzzerId = store.addBlock('buzzer')!
    const view = mount(BlockFields, { props: { block: store.findBlock(buzzerId)! } })
    expect(view.find('[data-input-caption="frequency"]').text()).toBe('Fréquence (Hz)')
    expect(view.find('[data-input-caption="duration"]').text()).toBe('Durée (ms)')
    await view.find('select[aria-label="mode"]').setValue('stop')
    await nextTick()
    expect(view.find('[data-input-caption="frequency"]').isVisible()).toBe(false)
    expect(view.find('[data-input-caption="duration"]').isVisible()).toBe(false)
    expect(view.find('[data-input-caption="pin"]').isVisible()).toBe(true)
    expect(view.find('[data-input-caption="mode"]').isVisible()).toBe(true)
    await view.find('select[aria-label="mode"]').setValue('continuous')
    await nextTick()
    expect(store.findBlock(buzzerId)?.fields.mode).toBe('continuous')
    expect(view.find('[data-input-caption="frequency"]').isVisible()).toBe(true)
    expect(view.find('[data-input-caption="duration"]').isVisible()).toBe(false)
    view.unmount()

    const logicId = store.addBlock('op_logic')!
    const logic = mount(BlockFields, { props: { block: store.findBlock(logicId)! } })
    await logic.find('select[aria-label="mode"]').setValue('not')
    await nextTick()
    expect(logic.find('[data-input-caption="left"]').isVisible()).toBe(true)
    expect(logic.find('[data-input-caption="right"]').isVisible()).toBe(false)
    logic.unmount()
  })

  it('COMP-LABEL-03: function arguments and nested expression operands also have captions', async () => {
    const store = useWorkspaceStore()
    const fn = store.createFunction()
    const first = store.addBlock('param', { name: 'vitesse' }, fn)!
    const second = store.addBlock('param', { name: 'distance' }, fn)!
    const callId = store.addBlock('function_call', { functionId: fn })!
    const call = mount(BlockFields, { props: { block: store.findBlock(callId)! } })
    expect(call.findAll('[data-input-caption]').map(item => item.text())).toEqual(['Fonction', 'vitesse', 'distance'])
    await call.find(`input[aria-label="Argument distance"]`).setValue(12)
    expect(store.findBlock(callId)?.fields[`arg_${second}`]).toBe(12)
    expect(call.find(`[data-input-caption="arg_${first}"]`).exists()).toBe(true)
    call.unmount()

    const sum = store.addBlock('op_add')!
    expect(store.setOperationField(sum, 'left', [], 'op_multiply', 2, 3)).toBe(true)
    const operation = mount(BlockFields, { props: { block: store.findBlock(sum)! } })
    const nested = operation.find('[data-arithmetic-expression]')
    expect(nested.find('[data-input-caption="left"]').text()).toBe('Entrée gauche')
    expect(nested.find('[data-input-caption="right"]').text()).toBe('Entrée droite')
    await nested.find('input[aria-label="Opérande left"]').setValue('7')
    expect(store.findBlock(sum)?.fields.left).toMatchObject({kind: 'operation', left: 7, right: 3})
    operation.unmount()

    const measure = store.addBlock('variable', { name: 'measure', dataType: 'long' })!
    expect(store.setBuiltinField(measure, 'value', [], makeBuiltin('op_map'))).toBe(true)
    const builtin = mount(BlockFields, { props: { block: store.findBlock(measure)! } })
    expect(builtin.find('[data-builtin-expression]').exists()).toBe(true)
    expect(builtin.findAll('[data-builtin-expression] [data-input-caption]').map(item => item.text())).toEqual([
      'Mode', 'Valeur', 'Min. entrée', 'Max. entrée', 'Min. sortie', 'Max. sortie',
    ])
    builtin.unmount()
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { generateArduinoCode } from '@/services/arduinoCode'
import BlockFields from '@/components/BlockFields.vue'

beforeEach(() => setActivePinia(createPinia()))
describe('type-aware value controls in Vue blocks', () => {
  it('component: variable and constant bool literals render switches and persist 0 or 1', async () => {
    const store=useWorkspaceStore()
    const variable=store.addBlock('variable',{name:'enabled',dataType:'bool'})!
    const constant=store.addBlock('constant',{name:'ready',dataType:'bool'})!
    for(const id of [variable,constant]) {
      const wrapper=mount(BlockFields,{props:{block:store.findBlock(id)!}})
      const input=wrapper.find('input[type="checkbox"][role="switch"][aria-label="value"]')
      expect(input.exists()).toBe(true)
      expect(wrapper.find('input[type="number"][aria-label="value"]').exists()).toBe(false)
      expect((input.element as HTMLInputElement).checked).toBe(false)
      await input.setValue(true)
      expect(store.findBlock(id)?.fields.value).toBe(1)
      await input.setValue(false)
      expect(store.findBlock(id)?.fields.value).toBe(0)
      wrapper.unmount()
    }
  })
  it('component: switching symbol data type updates the value control without replacing styling', async () => {
    const store=useWorkspaceStore()
    const id=store.addBlock('variable',{name:'sample'})!
    const wrapper=mount(BlockFields,{props:{block:store.findBlock(id)!}})
    const select=wrapper.find('select[aria-label="dataType"]')
    await select.setValue('bool')
    expect(wrapper.find('input[role="switch"][aria-label="value"]').exists()).toBe(true)
    await select.setValue('double')
    const number=wrapper.find('input[type="number"][aria-label="value"]')
    expect(number.attributes('step')).toBe('any')
    expect(number.attributes('inputmode')).toBe('decimal')
    await number.setValue('12.25')
    expect(store.findBlock(id)?.fields.value).toBe(12.25)
    // Strict type validation refuses int while a fractional value is still stored.
    await select.setValue('int')
    expect(store.findBlock(id)?.fields.dataType).toBe('double')
    expect(wrapper.find('input[type="number"][aria-label="value"]').attributes('step')).toBe('any')
    await number.setValue('12')
    await select.setValue('int')
    expect(store.findBlock(id)?.fields.dataType).toBe('int')
    expect(wrapper.find('input[type="number"][aria-label="value"]').attributes('step')).toBe('1')
    wrapper.unmount()
  })
  it('component: integer editor exposes byte boundaries and clamps input on change', async () => {
    const store=useWorkspaceStore()
    const id=store.addBlock('variable',{name:'counter',dataType:'byte'})!
    const wrapper=mount(BlockFields,{props:{block:store.findBlock(id)!}})
    const input=wrapper.find('input[type="number"][aria-label="value"]')
    expect(input.attributes('min')).toBe('0')
    expect(input.attributes('max')).toBe('255')
    expect(input.attributes('step')).toBe('1')
    await input.setValue('999')
    expect(store.findBlock(id)?.fields.value).toBe(255)
    await input.setValue('-123')
    expect(store.findBlock(id)?.fields.value).toBe(0)
    wrapper.unmount()
  })
  it('component: character editor stores ASCII code from a single letter', async () => {
    const store=useWorkspaceStore()
    const id=store.addBlock('constant',{name:'letter',dataType:'char',value:0})!
    const wrapper=mount(BlockFields,{props:{block:store.findBlock(id)!}})
    const input=wrapper.find('input[type="text"][aria-label="value"]')
    expect(input.attributes('maxlength')).toBe('1')
    await input.setValue('A')
    expect(store.findBlock(id)?.fields.value).toBe(65)
    expect(generateArduinoCode(store.blocks)).toContain('const char ab_const_letter = 65;')
    wrapper.unmount()
  })
  it('component: bool comparison switches only the opposite scalar operand and supports else-if', async () => {
    const store=useWorkspaceStore()
    store.addBlock('variable',{name:'enabled',dataType:'bool'})!
    const conditional=store.addBlock('if')!
    const branch=store.addBlock('else_if')!
    const w1=mount(BlockFields,{props:{block:store.findBlock(conditional)!}})
    expect(w1.find('input[aria-label="right"]').attributes('type')).toBe('number')
    expect(store.setFieldReference(conditional,'left','variable','enabled')).toBe(true)
    await nextTick()
    const right=w1.find('input[type="checkbox"][role="switch"][aria-label="right"]')
    expect(right.exists()).toBe(true)
    await right.setValue(true)
    expect(store.findBlock(conditional)?.fields.right).toBe(1)
    const w2=mount(BlockFields,{props:{block:store.findBlock(branch)!}})
    expect(store.setFieldReference(branch,'right','variable','enabled')).toBe(true)
    await nextTick()
    expect(w2.find('input[type="checkbox"][role="switch"][aria-label="left"]').exists()).toBe(true)
    w1.unmount();w2.unmount()
  })
  it('component: comparison editors follow function bool return and change dynamically to decimal or char', async () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','bool')).toBe(true)
    const cmp=store.addBlock('if')!
    const wrapper=mount(BlockFields,{props:{block:store.findBlock(cmp)!}})
    expect(store.setFunctionValue(cmp,'left',[],fn)).toBe(true)
    await nextTick()
    expect(wrapper.find('input[role="switch"][aria-label="right"]').exists()).toBe(true)
    store.addBlock('variable',{name:'measure',dataType:'double'})
    expect(store.setFieldReference(cmp,'left','variable','measure')).toBe(true)
    await nextTick()
    expect(wrapper.find('input[type="number"][aria-label="right"]').attributes('step')).toBe('any')
    store.addBlock('constant',{name:'letter',dataType:'char',value:65})
    expect(store.setFieldReference(cmp,'left','constant','letter')).toBe(true)
    await nextTick()
    expect(wrapper.find('input[type="text"][aria-label="right"]').attributes('maxlength')).toBe('1')
    wrapper.unmount()
  })
  it('component: function bool arguments and nested function calls use switches matching parameter types', async () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','int')).toBe(true)
    const param=store.addBlock('param',{name:'enabled',dataType:'bool'},fn)!
    const call=store.addBlock('function_call',{functionId:fn})!
    const callWrapper=mount(BlockFields,{props:{block:store.findBlock(call)!}})
    const switchInput=callWrapper.find('input[role="switch"][aria-label="Argument enabled"]')
    expect(switchInput.exists()).toBe(true)
    await switchInput.setValue(true)
    expect(store.findBlock(call)?.fields[`arg_${param}`]).toBe(1)
    const target=store.addBlock('variable',{name:'result',dataType:'int'})!
    expect(store.setFunctionValue(target,'value',[],fn)).toBe(true)
    const valueWrapper=mount(BlockFields,{props:{block:store.findBlock(target)!}})
    const arg=valueWrapper.find(`input[role="switch"][aria-label="Opérande arg_${param}"]`)
    expect(arg.exists()).toBe(true)
    await arg.setValue(true)
    expect(store.findBlock(target)?.fields.value).toMatchObject({args:{[`arg_${param}`]:1}})
    callWrapper.unmount();valueWrapper.unmount()
  })
})

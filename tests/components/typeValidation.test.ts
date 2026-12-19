import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import BlockFields from '~/components/BlockFields.vue'
import { parameterTypes } from '#shared/types/blocks'
import { useWorkspaceStore } from '~/stores/workspace'
import { generateArduinoCode } from '~/services/arduinoCode'

beforeEach(() => setActivePinia(createPinia()))
describe('typed editor selectors', () => {
  it('component: function definition exposes all return types without altering component styling', async () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const wrapper=mount(BlockFields,{props:{block:store.findBlock(fn)!}})
    const selector=wrapper.find('select[aria-label="returnType"]')
    expect(selector.findAll('option').map(option=>option.attributes('value'))).toEqual([...parameterTypes])
    await selector.setValue('unsigned long')
    expect(store.functionReturnType(fn)).toBe('unsigned long')
    expect(generateArduinoCode(store.blocks)).toContain('unsigned long ab_fn_fonction()')
    wrapper.unmount()
  })
  it('component: value reference dropdown only exposes declarations of exact destination type', async () => {
    const store=useWorkspaceStore()
    store.addBlock('variable',{name:'floatVar',dataType:'float'})
    store.addBlock('variable',{name:'intVar',dataType:'int'})
    const target=store.addBlock('constant',{name:'result',dataType:'int'})!
    expect(store.setFieldReference(target,'value','variable','intVar')).toBe(true)
    const wrapper=mount(BlockFields,{props:{block:store.findBlock(target)!}})
    const selector=wrapper.find('select[aria-label="Référence value"]')
    expect(selector.findAll('option').map(o=>o.attributes('value'))).toEqual(['','intVar'])
    wrapper.unmount()
  })
  it('component: value function dropdown filters incompatible return types', async () => {
    const store=useWorkspaceStore()
    const floatFn=store.createFunction()
    const intFn=store.createFunction()
    expect(store.updateField(intFn,'returnType','int')).toBe(true)
    const target=store.addBlock('variable',{name:'destination',dataType:'int'})!
    expect(store.setFunctionValue(target,'value',[],intFn)).toBe(true)
    const wrapper=mount(BlockFields,{props:{block:store.findBlock(target)!}})
    const selector=wrapper.find('select[aria-label="Fonction utilisée en valeur"]')
    expect(selector.findAll('option').map(o=>o.attributes('value'))).toEqual([intFn])
    expect(selector.findAll('option').some(o=>o.attributes('value')===floatFn)).toBe(false)
    wrapper.unmount()
  })
  it('component: return value parameter dropdown filters its function parameters by type', async () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','int')).toBe(true)
    store.addBlock('param',{name:'distance',dataType:'float'},fn)
    const pInt=store.addBlock('param',{name:'compte',dataType:'int'},fn)!
    const ret=store.addBlock('function_return',{},fn)!
    expect(store.setCurrentParameterReference(ret,'value',[])).toBe(true)
    const wrapper=mount(BlockFields,{props:{block:store.findBlock(ret)!}})
    const selector=wrapper.find('select[aria-label="Paramètre value"]')
    expect(selector.findAll('option').map(o=>o.attributes('value'))).toEqual(['',pInt])
    wrapper.unmount()
  })
})

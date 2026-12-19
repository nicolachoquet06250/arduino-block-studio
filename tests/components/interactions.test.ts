import './nuxtAutoImport'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import App from '~/pages/editor.vue'
import BlockFields from '~/components/BlockFields.vue'
import WorkspaceCanvas from '~/components/WorkspaceCanvas.vue'
import ArduinoSimulator from '~/components/ArduinoSimulator.vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useUiStore } from '~/stores/ui'
import { useSimulatorStore } from '~/stores/simulator'
import { useDragTrash } from '~/composables/useDragTrash'
import { PROJECTS_STORAGE_KEY } from '~/services/projects'

beforeEach(() => { localStorage.removeItem(PROJECTS_STORAGE_KEY); setActivePinia(createPinia()) })

function mountApp() {
  const pinia=createPinia()
  const wrapper=mount(App, {global:{plugins:[pinia]}})
  return { wrapper, pinia, workspace:useWorkspaceStore(pinia), ui:useUiStore(pinia) }
}

describe('Vue component interactions and handlers', () => {

  it('component: function value drop renders a function selector with editable arguments', async () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    const p=workspace.addBlock('param',{name:'distance'},fn)!
    const delay=workspace.addBlock('delay')!
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(delay)!}})
    const slot=wrapper.find('[data-expression-field="ms"]')
    await slot.trigger('drop',{dataTransfer:{getData:()=>JSON.stringify({action:'add',key:'function_call'})}})
    await nextTick()
    expect(wrapper.find('[data-function-expression]').exists()).toBe(true)
    expect(wrapper.find('select[aria-label="Fonction utilisée en valeur"]').exists()).toBe(true)
    const input=wrapper.find('[data-function-expression] input[type="number"]')
    await input.setValue('73')
    expect(workspace.findBlock(delay)?.fields.ms).toEqual({kind:'function',functionId:fn,args:{[`arg_${p}`]:73}})
    wrapper.unmount()
  })
  it('component: function value switches between signatures without a manual mode', async () => {
    const workspace=useWorkspaceStore()
    const first=workspace.createFunction()
    workspace.addBlock('param',{name:'premier'},first)
    const second=workspace.createFunction()
    const secondParam=workspace.addBlock('param',{name:'autre'},second)!
    const delay=workspace.addBlock('delay')!
    workspace.setFunctionValue(delay,'ms',[],first)
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(delay)!}})
    const selector=wrapper.find('select[aria-label="Fonction utilisée en valeur"]')
    expect(selector.findAll('option')).toHaveLength(2)
    await selector.setValue(second)
    expect(workspace.findBlock(delay)?.fields.ms).toEqual({
      kind:'function',functionId:second,args:{[`arg_${secondParam}`]:0}
    })
    wrapper.unmount()
  })
  it('component: function value can be nested inside arithmetic operand', async () => {
    const workspace=useWorkspaceStore()
    workspace.createFunction()
    const out=workspace.addBlock('serial_print')!
    workspace.setOperationField(out,'msg',[],'op_add',1,2)
    workspace.setFunctionValue(out,'msg',['right'],workspace.functions[0]!.id)
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(out)!}})
    expect(wrapper.find('[data-arithmetic-expression]').exists()).toBe(true)
    expect(wrapper.find('[data-function-expression]').exists()).toBe(true)
    expect(wrapper.find('[data-expression-path="right"]').exists()).toBe(true)
    wrapper.unmount()
  })


  it('component: parameter definition offers Arduino types and nested usage selects declared parameters', async () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    const def=workspace.addBlock('param',{name:'distance'},fn)!
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(def)!}})
    const types=wrapper.find('select[aria-label="dataType"]')
    expect(types.findAll('option').map(o=>o.attributes('value'))).toContain('unsigned long')
    await types.setValue('double')
    expect(workspace.functionParameters(fn)[0]?.dataType).toBe('double')
    const ifId=workspace.addBlock('if',{},fn)!
    const usage=workspace.addBlock('param',{},ifId)!
    const usageUI=mount(BlockFields,{props:{block:workspace.findBlock(usage)!}})
    expect(usageUI.find('select[aria-label="Paramètre utilisé"]').exists()).toBe(true)
    expect(usageUI.find('input[aria-label="name"]').exists()).toBe(false)
    expect(usageUI.find('select[aria-label="dataType"]').exists()).toBe(false)
    wrapper.unmount()
    usageUI.unmount()
  })
  it('component: a return parameter reference uses a scoped selector', async () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    expect(workspace.updateField(fn,'returnType','int')).toBe(true)
    const first=workspace.addBlock('param',{name:'x'},fn)!
    const second=workspace.addBlock('param',{name:'y'},fn)!
    const returned=workspace.addBlock('function_return',{},fn)!
    expect(workspace.setCurrentParameterReference(returned,'value',[])).toBe(true)
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(returned)!}})
    const selector=wrapper.find('select[aria-label="Paramètre value"]')
    expect(selector.exists()).toBe(true)
    expect(selector.findAll('option').map(o=>o.attributes('value'))).toEqual(['',first,second])
    await selector.setValue(second)
    expect(workspace.findBlock(returned)?.fields.value).toMatchObject({kind:'parameter',parameterId:second})
    wrapper.unmount()
  })

  it('component: function tabs preserve setup and rename or delete custom functions', async () => {
    const workspace=useWorkspaceStore()
    const wrapper=mount(WorkspaceCanvas)
    expect(wrapper.find('[data-function-tab="setup"]').exists()).toBe(true)
    expect(wrapper.find('[aria-label="Supprimer la fonction Setup"]').exists()).toBe(false)
    await wrapper.findAll('button').find(b=>b.text().includes('Nouvelle fonction'))!.trigger('click')
    const id=workspace.activeFunctionId!
    const tab=wrapper.find(`[data-function-tab="${id}"]`)
    expect(tab.exists()).toBe(true)
    await tab.trigger('dblclick')
    const input=wrapper.find('input[aria-label="Renommer la fonction"]')
    expect(input.exists()).toBe(true)
    await input.setValue('moteur')
    await input.trigger('keydown.enter')
    expect(workspace.functions[0]?.fields.name).toBe('moteur')
    await wrapper.find(`[aria-label="Supprimer la fonction moteur"]`).trigger('click')
    expect(workspace.functions).toHaveLength(0)
    expect(workspace.activeFunctionId).toBeNull()
    wrapper.unmount()
  })
  it('component: function call selector dynamically reflects the selected function parameters', async () => {
    const workspace=useWorkspaceStore()
    const f1=workspace.createFunction()
    const p1=workspace.addBlock('param',{name:'vitesse'},f1)!
    const f2=workspace.createFunction()
    const p2=workspace.addBlock('param',{name:'distance'},f2)!
    const call=workspace.addBlock('function_call',{functionId:f1})!
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(call)!}})
    const select=wrapper.find('select[aria-label="Fonction à appeler"]')
    expect(select.findAll('option')).toHaveLength(2)
    expect(wrapper.find('input[aria-label="Argument vitesse"]').exists()).toBe(true)
    await select.setValue(f2)
    expect(workspace.findBlock(call)?.fields[`arg_${p1}`]).toBeUndefined()
    expect(wrapper.find('input[aria-label="Argument distance"]').exists()).toBe(true)
    await wrapper.find('input[aria-label="Argument distance"]').setValue(45)
    expect(workspace.findBlock(call)?.fields[`arg_${p2}`]).toBe(45)
    wrapper.unmount()
  })
  it('component: parameter used as a value displays its current declaration name', async () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    const p=workspace.addBlock('param',{name:'angle'},fn)!
    const delay=workspace.addBlock('delay',{},fn)!
    workspace.setParameterReference(delay,'ms',[],p)
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(delay)!}})
    expect(wrapper.find('[data-parameter-reference="true"]').text()).toContain('angle')
    workspace.updateField(p,'name','amplitude')
    await nextTick()
    expect(wrapper.find('[data-parameter-reference="true"]').text()).toContain('amplitude')
    wrapper.unmount()
  })

  it('component: arithmetic expression slot renders nested editable numeric inputs', async () => {
    const workspace=useWorkspaceStore()
    const id=workspace.addBlock('delay')!
    expect(workspace.setOperationField(id,'ms',[],'op_add',2,3)).toBe(true)
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(id)!}})
    expect(wrapper.find('[data-arithmetic-expression]').exists()).toBe(true)
    const operands=wrapper.findAll('input[type="number"]')
    expect(operands).toHaveLength(2)
    await operands[0]!.setValue(8)
    await operands[1]!.setValue(5)
    expect(workspace.findBlock(id)?.fields.ms).toEqual({kind:'operation',operator:'+',left:8,right:5})
    wrapper.unmount()
  })
  it('component: nested arithmetic references keep declared variable selection locked', async () => {
    const workspace=useWorkspaceStore()
    workspace.addBlock('variable',{mode:'init',name:'height'})
    workspace.addBlock('variable',{mode:'init',name:'width'})
    const id=workspace.addBlock('delay')!
    workspace.setOperationField(id,'ms',[],'op_multiply',0,3)
    workspace.setFieldReference(id,'ms','variable','height',['left'])
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(id)!}})
    const select=wrapper.find('select[aria-label="Référence left"]')
    expect(select.exists()).toBe(true)
    expect(select.findAll('option').map(o=>o.attributes('value'))).toEqual(['','height','width'])
    expect(wrapper.find('[data-usage-locked="true"]').exists()).toBe(true)
    await select.setValue('width')
    expect(workspace.findBlock(id)?.fields.ms).toMatchObject({left:{kind:'reference',mode:'use',symbol:'variable',name:'width'}})
    wrapper.unmount()
  })
  it('component: dropping an arithmetic block on a scalar input builds a nested editor', async () => {
    const workspace=useWorkspaceStore()
    const id=workspace.addBlock('delay')!
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(id)!}})
    const slot=wrapper.find('[data-expression-field="ms"]')
    await slot.trigger('drop',{dataTransfer:{getData:()=>JSON.stringify({action:'add',key:'op_modulo'})}})
    expect(workspace.findBlock(id)?.fields.ms).toEqual({kind:'operation',operator:'%',left:0,right:1})
    await nextTick()
    expect(wrapper.find('[data-arithmetic-expression]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('component: assignment mode presents declared variables in a select and restores free initializations', async () => {
    const workspace = useWorkspaceStore()
    workspace.addBlock('variable', { mode: 'init', name: 'counter' })
    workspace.addBlock('variable', { mode: 'init', name: 'distance' })
    workspace.addBlock('constant', { mode: 'init', name: 'MAX' })
    const id = workspace.addBlock('variable', { mode: 'init', name: 'temporary' })!
    const wrapper = mount(BlockFields, { props: { block: workspace.findBlock(id)! } })
    await wrapper.find('select[aria-label="mode"]').setValue('assign')
    const select = wrapper.find('select[aria-label="name"]')
    expect(select.exists()).toBe(true)
    expect(wrapper.find('input[aria-label="name"]').exists()).toBe(false)
    expect(select.findAll('option').map(o => o.attributes('value'))).toEqual(['', 'counter', 'distance'])
    expect((select.element as HTMLSelectElement).value).toBe('counter')
    await select.setValue('distance')
    expect(workspace.findBlock(id)?.fields.name).toBe('distance')
    await wrapper.find('select[aria-label="mode"]').setValue('init')
    expect(wrapper.find('select[aria-label="name"]').exists()).toBe(false)
    const nameInput = wrapper.find('input[aria-label="name"]')
    expect(nameInput.exists()).toBe(true)
    await nameInput.setValue('newName')
    expect(workspace.findBlock(id)?.fields.name).toBe('newName')
    wrapper.unmount()
  })
  it('component: assignment select is disabled when no other variable is declared', async () => {
    const workspace = useWorkspaceStore()
    const id = workspace.addBlock('variable', { mode: 'init', name: 'lonely' })!
    const wrapper = mount(BlockFields, { props: { block: workspace.findBlock(id)! } })
    await wrapper.find('select[aria-label="mode"]').setValue('assign')
    const select = wrapper.find('select[aria-label="name"]')
    expect(select.exists()).toBe(true)
    expect(select.attributes('disabled')).toBeDefined()
    expect(select.text()).toContain('Aucune déclaration')
    expect(workspace.findBlock(id)?.fields.name).toBe('')
    expect(wrapper.find('input[aria-label="name"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('component: usage-mode variable selector lists only declared variable names', async () => {
    const workspace = useWorkspaceStore()
    workspace.addBlock('variable', { mode:'init', name:'position' })
    workspace.addBlock('variable', { mode:'init', name:'vitesse' })
    workspace.addBlock('variable', { mode:'assign', name:'ignore' })
    workspace.addBlock('constant', { mode:'init', name:'max' })
    const id = workspace.addBlock('variable', { mode:'assign', name:'arbitrary' })!
    const wrapper=mount(BlockFields, {props:{block:workspace.findBlock(id)!}})
    await wrapper.find('select[aria-label="mode"]').setValue('use')
    const select=wrapper.find('select[aria-label="name"]')
    expect(select.exists()).toBe(true)
    expect(wrapper.find('input[aria-label="name"]').exists()).toBe(false)
    expect(select.findAll('option').map(o=>o.attributes('value'))).toEqual(['','position','vitesse'])
    expect(workspace.findBlock(id)?.fields.name).toBe('position')
    await select.setValue('vitesse')
    expect(workspace.findBlock(id)?.fields.name).toBe('vitesse')
    wrapper.unmount()
  })
  it('component: usage-mode constant selector lists only declared constants', async () => {
    const workspace = useWorkspaceStore()
    workspace.addBlock('variable', { mode:'init', name:'vitesse' })
    workspace.addBlock('constant', { mode:'init', name:'seuil' })
    workspace.addBlock('constant', { mode:'init', name:'limite' })
    const id=workspace.addBlock('constant', { mode:'use', name:'seuil' })!
    const wrapper=mount(BlockFields, {props:{block:workspace.findBlock(id)!}})
    const select=wrapper.find('select[aria-label="name"]')
    expect(select.findAll('option').map(o=>o.attributes('value'))).toEqual(['','seuil','limite'])
    expect(wrapper.find('input[aria-label="name"]').exists()).toBe(false)
    await select.setValue('limite')
    expect(workspace.findBlock(id)?.fields.name).toBe('limite')
    wrapper.unmount()
  })
  it('component: reference chips choose declared symbols through a select only', async () => {
    const workspace = useWorkspaceStore()
    workspace.addBlock('variable', {mode:'init',name:'temperature'})
    workspace.addBlock('variable', {mode:'init',name:'pression'})
    workspace.addBlock('constant', {mode:'init',name:'seuil'})
    const delay=workspace.addBlock('delay')!
    workspace.setFieldReference(delay,'ms','variable','temperature')
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(delay)!}})
    const select=wrapper.find('select[aria-label="Référence ms"]')
    expect(select.exists()).toBe(true)
    expect(wrapper.find('input[aria-label="Référence ms"]').exists()).toBe(false)
    expect(select.findAll('option').map(o=>o.attributes('value'))).toEqual(['','temperature','pression'])
    await select.setValue('pression')
    expect(workspace.findBlock(delay)?.fields.ms).toEqual({kind:'reference',symbol:'variable',mode:'use',name:'pression'})
    expect(wrapper.find('[data-usage-locked="true"]').exists()).toBe(true)
    wrapper.unmount()
  })
  it('component: no declared symbols disables usage and reference selectors', async () => {
    const workspace = useWorkspaceStore()
    const id=workspace.addBlock('variable', {mode:'assign',name:'any'})!
    const wrapper=mount(BlockFields,{props:{block:workspace.findBlock(id)!}})
    await wrapper.find('select[aria-label="mode"]').setValue('use')
    const select=wrapper.find('select[aria-label="name"]')
    expect(select.attributes('disabled')).toBeDefined()
    expect(select.text()).toContain('Aucune déclaration')
    expect(wrapper.find('input[aria-label="name"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('component: drawers open, switch and close through overlay and Escape', async () => {
    const {wrapper}=mountApp()
    await nextTick()
    const uiTabState = () => useUiStore().rightTab
    const left=wrapper.find('[aria-label="Afficher la palette de blocs"]')
    const right=wrapper.find('[aria-label="Afficher le simulateur et le code"]')
    await left.trigger('click')
    expect(left.attributes('aria-expanded')).toBe('true')
    await right.trigger('click')
    await wrapper.find('#tab-btn-code').trigger('click')
    expect(uiTabState()).toBe('code')
    await wrapper.find('#tab-btn-sim').trigger('click')
    expect(uiTabState()).toBe('sim')
    expect(left.attributes('aria-expanded')).toBe('false')
    expect(right.attributes('aria-expanded')).toBe('true')
    await wrapper.find('[aria-label="Fermer les panneaux"]').trigger('click')
    expect(right.attributes('aria-expanded')).toBe('false')
    await left.trigger('click')
    window.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape'}))
    await nextTick()
    expect(left.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })
  it('component: examples dropdown remains open until outside click or example selection', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] }, attachTo: document.body })
    const project = wrapper.find('#btn-project-menu')
    await project.trigger('click')
    const trigger = wrapper.find('#btn-examples')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('mouseenter')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('#header-project-examples [role="menuitem"]').length).toBeGreaterThan(1)

    // Interactions inside the menu should not close the menu.
    wrapper.find('#header-project-examples').element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(trigger.attributes('aria-expanded')).toBe('true')

    // Only an actual submenu is marked by a chevron.
    expect(trigger.find('i.fa-chevron-right').exists()).toBe(true)
    for (const id of ['btn-projects']) {
      expect(wrapper.find('#' + id).find('i.fa-chevron-right').exists()).toBe(false)
    }
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(project.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('#header-project-examples').exists()).toBe(false)

    await project.trigger('click')
    await wrapper.find('#btn-examples').trigger('click')
    await wrapper.find('#header-project-examples [role="menuitem"]').trigger('click')
    expect(project.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })
  it('component: loading another example updates blocks and closes menu', async () => {
    const {wrapper,workspace,ui}=mountApp()
    await nextTick()
    await wrapper.find('#btn-project-menu').trigger('click')
    await wrapper.find('#btn-examples').trigger('click')
    expect(wrapper.find('#btn-examples').attributes('aria-expanded')).toBe('true')
    const example=wrapper.findAll('#header-project-examples [role="menuitem"]').find(w=>w.text().includes('Servomoteur'))
    expect(example).toBeDefined()
    await example!.trigger('click')
    expect(workspace.blocks.length).toBe(2)
    expect(workspace.blocks.some(b=>b.children.some(c=>c.key==='servo_write'))).toBe(true)
    expect(wrapper.find('#btn-project-menu').attributes('aria-expanded')).toBe('false')
    expect(ui.notices.at(-1)?.type).toBe('success')
    const toast=wrapper.find('[aria-label="Fermer : Exemple chargé."]')
    expect(toast.exists()).toBe(true)
    await toast.trigger('click')
    expect(ui.notices.some(n=>n.message==='Exemple chargé.')).toBe(false)
    wrapper.unmount()
  })
  it('component: header simulation and clear buttons change state', async () => {
    const {wrapper,workspace,ui}=mountApp()
    await nextTick()
    await wrapper.find('#btn-run').trigger('click')
    expect(useSimulatorStore().running).toBe(true)
    await wrapper.find('#btn-run').trigger('click')
    expect(useSimulatorStore().running).toBe(false)
    await wrapper.find('[data-trash-trigger]').trigger('click')
    expect(workspace.blockCount).toBe(0)
    expect(ui.notices.length).toBeGreaterThan(0)
    useSimulatorStore().appendSerial('test')
    await nextTick()
    await wrapper.find('#serial-clear').trigger('click')
    expect(useSimulatorStore().serialLines).toHaveLength(0)
    wrapper.unmount()
  })
  it('component: add child modal inserts statement and closes', async () => {
    const {wrapper,workspace,ui}=mountApp()
    await nextTick()
    const id=workspace.blocks.find(b=>b.key==='setup')!.id
    ui.childModalParent=id
    await nextTick()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    const add=wrapper.findAll('[role="dialog"] button').find(b=>b.text().includes('Attendre'))
    await add!.trigger('click')
    expect(ui.childModalParent).toBeNull()
    expect(workspace.findBlock(id)?.children.some(b=>b.key==='delay')).toBe(true)
    ui.childModalParent=id
    await nextTick()
    await wrapper.find('[role="dialog"] [aria-label="Fermer"]').trigger('click')
    expect(ui.childModalParent).toBeNull()
    ui.childModalParent=id
    await nextTick()
    const overlay=wrapper.find('#add-child-modal')
    await overlay.trigger('click')
    expect(ui.childModalParent).toBeNull()
    wrapper.unmount()
  })
  it('component: number fields clamp inputs and serial text updates the model', async () => {
    const store=useWorkspaceStore()
    const delay=store.addBlock('analog_write')!
    const wrapper=mount(BlockFields,{props:{block:store.findBlock(delay)!}})
    await wrapper.find('input[type="number"]').setValue('999999')
    expect(Number(store.findBlock(delay)?.fields.val)).toBe(255)
    const name=store.addBlock('matrix_custom')!
    await wrapper.setProps({block:store.findBlock(name)!})
    await wrapper.find('input[type="text"]').setValue('My motif')
    expect(store.findBlock(name)?.fields.name).toBe('My motif')
    wrapper.unmount()
  })
  it('component: select fields retain numeric option types', async () => {
    const store=useWorkspaceStore()
    const id=store.addBlock('pin_mode')!
    const wrapper=mount(BlockFields,{props:{block:store.findBlock(id)!}})
    const select=wrapper.find('select')
    expect(select.exists()).toBe(true)
    const options=select.findAll('option')
    expect(options.length).toBeGreaterThan(1)
    await select.setValue(options[1]!.attributes('value')!)
    expect(store.findBlock(id)?.fields.pin).not.toBeUndefined()
    wrapper.unmount()

    // Every defined mode must display an actual label, even when it has no translation.
    const modeKeys = [
      'variable', 'constant', 'digital_read', 'for_loop', 'while_loop',
      'op_logic', 'op_map', 'time_millis', 'serial_read', 'buzzer', 'pin_mode',
    ] as const
    for (const key of modeKeys) {
      const blockId = store.addBlock(key)
      expect(blockId, `Cannot create ${key}`).not.toBeNull()
      const view = mount(BlockFields, { props: { block: store.findBlock(blockId!)! } })
      const mode = view.find('select[aria-label="mode"]')
      expect(mode.exists(), key).toBe(true)
      for (const option of mode.findAll('option')) {
        const value = option.attributes('value')
        expect(value, `${key} option value`).toBeDefined()
        const text = option.text().trim()
        expect(text, `${key} option ${value}`).not.toBe('')
        if (!['init', 'use', 'assign'].includes(value!)) {
          expect(text, `${key} option ${value}`).toBe(value)
        }
      }
      view.unmount()
    }
  })
  it('component: simulated I/O controls present digital, serial and buzzer states', async () => {
    const wrapper = mount(ArduinoSimulator)
    const sim = useSimulatorStore()
    expect(wrapper.findAll('[data-sim-io-section]')).toHaveLength(3)
    expect(wrapper.find('[data-sim-io-section="digital"]').exists()).toBe(true)
    expect(wrapper.find('[data-sim-io-section="serial"]').exists()).toBe(true)
    expect(wrapper.find('[data-sim-io-section="buzzer"]').exists()).toBe(true)

    for (const [section, icon] of [
      ['digital', 'fa-toggle-on'], ['serial', 'fa-terminal'], ['buzzer', 'fa-volume-high'],
    ] as const) {
      const pictogram = wrapper.find(`[data-sim-io-section="${section}"] h3 > i.fa-solid.${icon}`)
      expect(pictogram.exists()).toBe(true)
      expect(pictogram.attributes('aria-hidden')).toBe('true')
      expect(pictogram.element.parentElement?.tagName).toBe('H3')
    }
    expect(wrapper.findAll('[data-sim-io-section] .controlIndex')).toHaveLength(0)

    const digital = wrapper.find('[aria-label="Basculer entrée D2"]')
    expect(digital.attributes('aria-pressed')).toBe('false')
    expect(digital.text()).toContain('LOW')
    await digital.trigger('click')
    expect(sim.digitalInputs[2]).toBe(true)
    expect(digital.attributes('aria-pressed')).toBe('true')
    expect(digital.text()).toContain('HIGH')

    const input = wrapper.find('input[aria-label="Message série entrant"]')
    await input.setValue('OK')
    await wrapper.find('[data-sim-io-section="serial"] form').trigger('submit')
    expect(sim.serialQueue).toEqual([79, 75])
    expect(input.element).toHaveProperty('value', '')

    const buzzer = wrapper.find('[data-sim-io-section="buzzer"]')
    expect(buzzer.text()).toContain('Silencieux')
    sim.buzzerPin = 8
    sim.buzzerFrequency = 523
    await nextTick()
    expect(buzzer.text()).toContain('523 Hz')
    expect(buzzer.text()).toContain('Broche D8')
    expect(buzzer.text()).toContain('ACTIF')
    wrapper.unmount()
  })
  it('component: serial console scrolls to latest line after reactive update', async () => {
    const wrapper=mount(ArduinoSimulator)
    const sim=useSimulatorStore()
    const console=wrapper.find('#serial-output').element as HTMLElement
    Object.defineProperty(console,'scrollHeight',{value:240,configurable:true})
    sim.appendSerial('A test message')
    await nextTick(); await nextTick()
    expect(console.scrollTop).toBe(240)
    wrapper.unmount()
  })
  it('component: root HTML5 drop inserts an instruction', async () => {
    const {wrapper,workspace}=mountApp()
    await nextTick()
    await wrapper.find('#workspace-blocks').trigger('drop',{
      dataTransfer:{getData:()=>JSON.stringify({action:'add',key:'delay'})},
    })
    expect(workspace.blockCount).toBe(8)
    const card=wrapper.find('[data-block-id]')
    const transfer={getData:()=>JSON.stringify({action:'move',id:card.attributes('data-block-id')!}),setData:vi.fn(),effectAllowed:'none'}
    await card.trigger('dragstart',{dataTransfer:transfer})
    expect(transfer.setData).toHaveBeenCalled()
    await card.trigger('dragend')
    wrapper.unmount()
  })
  it('component: block dragover sets a visible hover marker', async () => {
    const {wrapper}=mountApp()
    await nextTick()
    const card=wrapper.find('[data-block-id="d1"]')
    const event=vi.spyOn(card.element,'getBoundingClientRect').mockReturnValue({top:100,height:100} as DOMRect)
    await card.trigger('dragover',{clientY:120})
    expect(card.attributes('draggable')).toBe('true')
    await card.trigger('dragleave',{clientY:120})
    const transfer={getData:()=>JSON.stringify({action:'move',id:card.attributes('data-block-id')!})}
    await card.trigger('drop',{dataTransfer:transfer,clientY:160})
    event.mockRestore()
    wrapper.unmount()
  })
  it('component: trash drop removes selected block and preserves siblings', async () => {
    const {wrapper,workspace}=mountApp()
    await nextTick()
    // The trash composable resolves its anchor through document.querySelector.
    document.body.appendChild(wrapper.element)
    const id=workspace.blocks.find(b=>b.key==='loop')!.id
    const trigger=wrapper.find('[data-trash-trigger]').element as HTMLElement
    vi.spyOn(trigger,'getBoundingClientRect').mockReturnValue({left:300,right:350,top:10,bottom:42} as DOMRect)
    const trash=useDragTrash()
    trash.start(id)
    trash.move(320,25)
    await nextTick()
    const zone=wrapper.find('[data-trash-drop-zone]')
    expect(zone.exists()).toBe(true)
    vi.spyOn(zone.element,'getBoundingClientRect').mockReturnValue({left:200,right:380,top:62,bottom:150} as DOMRect)
    zone.element.dispatchEvent(new MouseEvent('drop',{bubbles:true,cancelable:true,clientX:300,clientY:100}))
    await nextTick()
    expect(workspace.findBlock(id)).toBeUndefined()
    expect(workspace.blocks.some(b=>b.key==='setup')).toBe(true)
    expect(trash.visible.value).toBe(false)
    wrapper.unmount()
  })
})

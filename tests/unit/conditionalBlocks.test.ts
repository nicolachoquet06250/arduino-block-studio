import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
import { applyReferenceDrop, parseReferencePayload, isBindableField } from '@/services/fieldReferences'
import { generateArduinoCode } from '@/services/arduinoCode'

beforeEach(() => setActivePinia(createPinia()))

describe('conditional branch adjacency', () => {
  it('accepts if, else-if, else as immediate siblings and nests instructions', () => {
    const workspace = useWorkspaceStore()
    const loop = workspace.addBlock('loop')!
    const ifId = workspace.addBlock('if', {}, loop)!
    const elseIf = workspace.addBlock('else_if', {}, loop)!
    const otherwise = workspace.addBlock('else', {}, loop)!
    expect([ifId, elseIf, otherwise].every(Boolean)).toBe(true)
    const action = workspace.addBlock('delay', {}, ifId)!
    expect(action).toBeTruthy()
    expect(workspace.findBlock(action)?.parentId).toBe(ifId)
    expect(workspace.findBlock(loop)?.children.map(x => x.key)).toEqual(['if','else_if','else'])
  })
  it('rejects orphan branches but accepts consecutive else-if blocks', () => {
    const workspace = useWorkspaceStore()
    expect(workspace.addBlock('else')).toBeNull()
    expect(workspace.addBlock('else_if')).toBeNull()
    expect(workspace.addBlock('if')).not.toBeNull()
    for (let i = 0; i < 4; i++) expect(workspace.addBlock('else_if')).not.toBeNull()
    expect(workspace.addBlock('else')).not.toBeNull()
    expect(workspace.addBlock('else_if')).toBeNull()
    expect(workspace.addBlock('else')).toBeNull()
    expect(workspace.blocks.map(block => block.key)).toEqual(['if', 'else_if', 'else_if', 'else_if', 'else_if', 'else'])
  })
  it('allows else-if to be placed between existing if and else but nothing else', () => {
    const workspace = useWorkspaceStore()
    workspace.addBlock('if')
    workspace.addBlock('else')
    expect(workspace.addBlock('delay', {}, null, 1)).toBeNull()
    expect(workspace.addBlock('if', {}, null, 1)).toBeNull()
    expect(workspace.addBlock('else_if', {}, null, 1)).not.toBeNull()
    expect(workspace.addBlock('else_if', {}, null, 2)).not.toBeNull()
    expect(workspace.addBlock('else_if', {}, null, 1)).not.toBeNull()
    for (let index = 1; index <= 3; index++) {
      expect(workspace.addBlock('delay', {}, null, index)).toBeNull()
      expect(workspace.addBlock('if', {}, null, index)).toBeNull()
    }
    expect(workspace.addBlock('delay', {}, null, 4)).toBeNull()
    expect(workspace.blocks.map(x=>x.key)).toEqual(['if', 'else_if', 'else_if', 'else_if', 'else'])
  })
  it('does not allow moving a branch away from its if or into a sealed gap', () => {
    const workspace = useWorkspaceStore()
    const ifId = workspace.addBlock('if')!
    const e = workspace.addBlock('else')!
    const action = workspace.addBlock('delay')!
    expect(workspace.moveBlock(action, null, 1)).toBe(false)
    expect(workspace.moveBlock(ifId, null, 3)).toBe(false)
    expect(workspace.moveBlock(e, null, 3)).toBe(false)
    expect(workspace.blocks.map(x=>x.key)).toEqual(['if','else','delay'])
  })
  it('deletes attached branches when deleting the parent if', () => {
    const workspace = useWorkspaceStore()
    const id = workspace.addBlock('if')!
    workspace.addBlock('else_if')
    workspace.addBlock('else_if')
    workspace.addBlock('else_if')
    workspace.addBlock('else')
    workspace.addBlock('delay')
    expect(workspace.removeBlock(id)).toBe(true)
    expect(workspace.blocks.map(x=>x.key)).toEqual(['delay'])
  })
  it('removes else-if without orphaning a connected else', () => {
    const workspace = useWorkspaceStore()
    workspace.addBlock('if')
    workspace.addBlock('else_if')
    const elseif = workspace.addBlock('else_if')!
    workspace.addBlock('else_if')
    workspace.addBlock('else')
    expect(workspace.removeBlock(elseif)).toBe(true)
    expect(workspace.blocks.map(x=>x.key)).toEqual(['if','else_if','else_if','else'])
  })
  it('reorders consecutive else-if branches without splitting their chain', () => {
    const workspace = useWorkspaceStore()
    workspace.addBlock('if')
    const first = workspace.addBlock('else_if', { left: 1 })!
    const second = workspace.addBlock('else_if', { left: 2 })!
    const third = workspace.addBlock('else_if', { left: 3 })!
    workspace.addBlock('else')
    expect(workspace.moveBlock(first, null, 4)).toBe(true)
    expect(workspace.blocks.slice(1, 4).map(b => b.id)).toEqual([second, third, first])
    expect(workspace.moveBlock(third, null, 1)).toBe(true)
    expect(workspace.blocks.map(b => b.key)).toEqual(['if', 'else_if', 'else_if', 'else_if', 'else'])
    const delay = workspace.addBlock('delay')!
    expect(workspace.moveBlock(delay, null, 3)).toBe(false)
  })
  it('moves an else-if to another conditional chain only at a valid sibling position', () => {
    const workspace = useWorkspaceStore()
    const setup = workspace.addBlock('setup')!
    const loop = workspace.addBlock('loop')!
    const firstIf = workspace.addBlock('if', {}, setup)!
    const one = workspace.addBlock('else_if', {}, setup)!
    workspace.addBlock('else_if', {}, setup)
    workspace.addBlock('else', {}, setup)
    const secondIf = workspace.addBlock('if', {}, loop)!
    workspace.addBlock('else', {}, loop)
    expect(workspace.moveBlock(one, loop, 1)).toBe(true)
    expect(workspace.findBlock(one)?.parentId).toBe(loop)
    expect(workspace.findBlock(setup)?.children.map(b => b.key)).toEqual(['if', 'else_if', 'else'])
    expect(workspace.findBlock(loop)?.children.map(b => b.key)).toEqual(['if', 'else_if', 'else'])
    expect(workspace.moveBlock(secondIf, setup, 2)).toBe(false)
    expect(workspace.findBlock(firstIf)).toBeDefined()
  })
})

describe('references, modes and Arduino code', () => {
  it('selects only initialized variable names when switching to assignment', () => {
    const workspace = useWorkspaceStore()
    workspace.addBlock('variable', { mode: 'init', name: 'counter', value: 1 })
    workspace.addBlock('variable', { mode: 'init', name: 'steps', value: 2 })
    workspace.addBlock('constant', { mode: 'init', name: 'MAX', value: 100 })
    const assign = workspace.addBlock('variable', { mode: 'init', name: 'temporary' })!
    expect(workspace.updateField(assign, 'mode', 'assign')).toBe(true)
    expect(workspace.declaredSymbols('variable')).toEqual(['counter', 'steps'])
    expect(workspace.findBlock(assign)?.fields.name).toBe('counter')
    expect(workspace.updateField(assign, 'name', 'MAX')).toBe(false)
    expect(workspace.updateField(assign, 'name', 'unknown')).toBe(false)
    expect(workspace.updateField(assign, 'name', 'steps')).toBe(true)
    workspace.updateField(assign, 'value', 42)
    expect(generateArduinoCode(workspace.blocks)).toContain('ab_var_steps = 42;')
  })
  it('disables assignment target when no variables are declared and restores initialization editing', () => {
    const workspace = useWorkspaceStore()
    const id = workspace.addBlock('variable', { mode: 'init', name: 'onlyDeclaration' })!
    workspace.addBlock('constant', { mode: 'init', name: 'unrelated' })
    expect(workspace.updateField(id, 'mode', 'assign')).toBe(true)
    expect(workspace.findBlock(id)?.fields.name).toBe('')
    expect(workspace.declaredSymbols('variable')).toEqual([])
    expect(workspace.updateField(id, 'name', 'onlyDeclaration')).toBe(false)
    expect(workspace.updateField(id, 'mode', 'init')).toBe(true)
    expect(workspace.updateField(id, 'name', 'newDeclaration')).toBe(true)
    expect(workspace.declaredSymbols('variable')).toEqual(['newDeclaration'])
  })

  it('collects unique declarations recursively and excludes usage or assignment blocks', () => {
    const workspace = useWorkspaceStore()
    const setup = workspace.addBlock('setup')!
    workspace.addBlock('variable', { mode:'init', name:'v1' }, setup)
    workspace.addBlock('variable', { mode:'init', name:'v2' })
    workspace.addBlock('variable', { mode:'init', name:'v1' })
    workspace.addBlock('variable', { mode:'assign', name:'notDeclared' })
    workspace.addBlock('constant', { mode:'init', name:'C1' })
    workspace.addBlock('constant', { mode:'use', name:'phantom' })
    expect(workspace.declaredSymbols('variable')).toEqual(['v1','v2'])
    expect(workspace.declaredSymbols('constant')).toEqual(['C1'])
  })
  it('switches a usage block to a declared symbol and rejects arbitrary names', () => {
    const workspace = useWorkspaceStore()
    const declaration = workspace.addBlock('variable', {mode:'init',name:'temperature'})!
    const other = workspace.addBlock('variable', {mode:'init',name:'speed'})!
    const usage = workspace.addBlock('variable', {mode:'assign',name:'invalid'})!
    expect(workspace.updateField(usage,'mode','use')).toBe(true)
    expect(workspace.findBlock(usage)?.fields.name).toBe('temperature')
    expect(workspace.updateField(usage,'name','phantom')).toBe(false)
    expect(workspace.updateField(usage,'name','speed')).toBe(true)
    expect(workspace.findBlock(usage)?.fields.name).toBe('speed')
    expect(workspace.updateField(declaration,'mode','use')).toBe(true)
    expect(workspace.declaredSymbols('variable')).toEqual(['speed'])
    expect(workspace.findBlock(declaration)?.fields.name).toBe('speed')
    expect(workspace.findBlock(other)?.fields.mode).toBe('init')
  })
  it('rejects undeclared expression drops and prevents free reference edits', () => {
    const workspace=useWorkspaceStore()
    const target=workspace.addBlock('delay')!
    expect(applyReferenceDrop(workspace,{action:'add',key:'variable'},target,'ms')).toBe(false)
    const declared=workspace.addBlock('variable',{mode:'init',name:'count'})!
    const constant=workspace.addBlock('constant',{mode:'init',name:'max'})!
    expect(applyReferenceDrop(workspace,{action:'add',key:'variable'},target,'ms')).toBe(true)
    expect(workspace.findBlock(target)?.fields.ms).toEqual({kind:'reference',symbol:'variable',mode:'use',name:'count'})
    expect(workspace.updateField(target,'ms',{kind:'reference',symbol:'variable',mode:'use',name:'unknown'})).toBe(false)
    expect(workspace.updateField(target,'ms',{kind:'reference',symbol:'variable',mode:'use',name:'count'})).toBe(true)
    expect(workspace.setFieldReference(target,'ms','constant','max')).toBe(true)
    expect(workspace.findBlock(target)?.fields.ms).toEqual({kind:'reference',symbol:'constant',mode:'use',name:'max'})
    expect(workspace.findBlock(declared)?.fields.mode).toBe('init')
    expect(workspace.findBlock(constant)?.fields.mode).toBe('init')
  })

  it('drops a variable as a locked usage in a numeric slot without moving its source', () => {
    const workspace = useWorkspaceStore()
    const variable = workspace.addBlock('variable', {mode:'init', name:'compteur', value:5})!
    const delay = workspace.addBlock('delay')!
    expect(applyReferenceDrop(workspace, {action:'move', id:variable}, delay, 'ms')).toBe(true)
    expect(workspace.findBlock(variable)?.fields.mode).toBe('init')
    expect(workspace.findBlock(delay)?.fields.ms).toEqual({kind:'reference', symbol:'variable', mode:'use', name:'compteur'})
    expect(workspace.blockCount).toBe(2)
    expect(generateArduinoCode(workspace.blocks)).toContain('delay(constrain(ab_var_compteur, 0, 60000));')
  })
  it('accepts palette references, rejects non-expression drops and keeps references independent', () => {
    const workspace = useWorkspaceStore()
    const output = workspace.addBlock('serial_print')!
    expect(applyReferenceDrop(workspace, {action:'add',key:'constant'}, output, 'msg')).toBe(false)
    workspace.addBlock('constant', {mode:'init', name:'limite', value:10})
    expect(applyReferenceDrop(workspace, {action:'add',key:'constant'}, output, 'msg')).toBe(true)
    expect(workspace.findBlock(output)?.fields.msg).toEqual({kind:'reference',symbol:'constant',mode:'use',name:'limite'})
    expect(applyReferenceDrop(workspace, {action:'add',key:'delay'}, output, 'msg')).toBe(false)
    expect(applyReferenceDrop(workspace, {action:'add',key:'variable'}, output, 'missing')).toBe(false)
    expect(parseReferencePayload('variable')).toEqual({action:'add',key:'variable'})
    expect(parseReferencePayload('{"action":"move","id":"abc"}')).toEqual({action:'move',id:'abc'})
    expect(parseReferencePayload('invalid')).toBeNull()
    expect(isBindableField('variable','name')).toBe(false)
    expect(isBindableField('if','left')).toBe(true)
    const matrix = workspace.addBlock('matrix_draw')!
    workspace.addBlock('constant', { mode:'init', name:'patternIndex', value:1 })
    expect(workspace.setFieldReference(matrix, 'pattern', 'constant', 'patternIndex')).toBe(true)
    const dynamicCode = generateArduinoCode(workspace.blocks)
    expect(dynamicCode).toContain('matrix_Selection_1[7][8]')
    expect(dynamicCode).toContain('constrain(ab_const_patternIndex, 0, 6)')
    const sim = useSimulatorStore()
    sim.execute({ id:'v', key:'constant', parentId:null, children:[], fields:{ mode:'init', name:'patternIndex', value: 1 } })
    sim.execute(workspace.findBlock(matrix)!)
    expect(sim.matrixName).toBe('Sourire')
  })
  it('generates structured C++ with declarations, assignments and chained branches', () => {
    const workspace = useWorkspaceStore()
    const init = workspace.addBlock('variable', { name:'score', mode:'init', value:3 })!
    expect(init).toBeTruthy()
    workspace.addBlock('constant', { name:'max value', mode:'init', value:8 })
    const conditional = workspace.addBlock('if', { left:0,operator:'>=', right:5 })!
    workspace.setFieldReference(conditional, 'left','variable','score')
    workspace.addBlock('serial_print',{msg:'ok'},conditional)
    workspace.addBlock('else_if',{left:1,operator:'==',right:2})
    workspace.addBlock('else_if',{left:2,operator:'==',right:3})
    workspace.addBlock('else_if',{left:3,operator:'==',right:4})
    workspace.addBlock('else')
    workspace.addBlock('variable',{name:'score',mode:'assign',value:10})
    const generated = generateArduinoCode(workspace.blocks)
    expect(generated).toContain('int ab_var_score = 0;')
    expect(generated).toContain('const int ab_const_max_value = 8;')
    expect(generated).toContain('ab_var_score = 3;')
    expect(generated).toContain('if (ab_var_score >= 5) {')
    expect(generated).toContain('else if (1 == 2) {')
    expect(generated).toContain('else if (2 == 3) {')
    expect(generated).toContain('else if (3 == 4) {')
    expect((generated.match(/else if \(/g) ?? []).length).toBe(3)
    expect(generated).toContain('else {')
    expect(generated).toContain('ab_var_score = 10;')
  })
  it('runs numeric comparisons and resolves variable and constant usages in the simulator', () => {
    const sim=useSimulatorStore()
    sim.execute({id:'v',key:'variable',parentId:null,children:[],fields:{mode:'init',name:'counter',value:12}})
    sim.execute({id:'c',key:'constant',parentId:null,children:[],fields:{mode:'init',name:'ceiling',value:15}})
    const reference = {kind:'reference' as const,symbol:'variable' as const,mode:'use' as const,name:'counter'}
    const bound = {kind:'reference' as const,symbol:'constant' as const,mode:'use' as const,name:'ceiling'}
    expect(sim.readNumber(reference)).toBe(12)
    expect(sim.readNumber(bound)).toBe(15)
    expect(sim.matchesCondition({id:'i',key:'if',parentId:null,children:[],fields:{left:reference,operator:'<',right:bound}})).toBe(true)
    sim.execute({id:'out',key:'analog_write',parentId:null,children:[],fields:{pin:9,val:reference}})
    expect(sim.led9).toBe(12)
    sim.execute({id:'s',key:'serial_print',parentId:null,children:[],fields:{msg:reference}})
    expect(sim.serialLines.at(-1)).toBe('12')
    sim.reset()
    expect(sim.readNumber(reference)).toBe(0)
  })
})

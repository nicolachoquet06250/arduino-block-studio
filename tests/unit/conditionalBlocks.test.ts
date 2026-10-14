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
  it('rejects orphan branches and consecutive else-if blocks', () => {
    const workspace = useWorkspaceStore()
    expect(workspace.addBlock('else')).toBeNull()
    expect(workspace.addBlock('else_if')).toBeNull()
    const initial = workspace.addBlock('if')!
    expect(initial).toBeTruthy()
    expect(workspace.addBlock('else_if')).toBeTruthy()
    expect(workspace.addBlock('else_if')).toBeNull()
    expect(workspace.addBlock('else')).toBeTruthy()
    expect(workspace.addBlock('else')).toBeNull()
  })
  it('allows else-if to be placed between existing if and else but nothing else', () => {
    const workspace = useWorkspaceStore()
    workspace.addBlock('if')
    workspace.addBlock('else')
    expect(workspace.addBlock('delay', {}, null, 1)).toBeNull()
    expect(workspace.addBlock('if', {}, null, 1)).toBeNull()
    expect(workspace.addBlock('else_if', {}, null, 1)).not.toBeNull()
    expect(workspace.addBlock('delay', {}, null, 1)).toBeNull()
    expect(workspace.addBlock('delay', {}, null, 2)).toBeNull()
    expect(workspace.blocks.map(x=>x.key)).toEqual(['if', 'else_if', 'else'])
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
    workspace.addBlock('else')
    workspace.addBlock('delay')
    expect(workspace.removeBlock(id)).toBe(true)
    expect(workspace.blocks.map(x=>x.key)).toEqual(['delay'])
  })
  it('removes else-if without orphaning a connected else', () => {
    const workspace = useWorkspaceStore()
    workspace.addBlock('if')
    const elseif = workspace.addBlock('else_if')!
    workspace.addBlock('else')
    expect(workspace.removeBlock(elseif)).toBe(true)
    expect(workspace.blocks.map(x=>x.key)).toEqual(['if','else'])
  })
})

describe('references, modes and Arduino code', () => {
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
    workspace.addBlock('else')
    workspace.addBlock('variable',{name:'score',mode:'assign',value:10})
    const generated = generateArduinoCode(workspace.blocks)
    expect(generated).toContain('int ab_var_score = 0;')
    expect(generated).toContain('const int ab_const_max_value = 8;')
    expect(generated).toContain('ab_var_score = 3;')
    expect(generated).toContain('if (ab_var_score >= 5) {')
    expect(generated).toContain('else if (1 == 2) {')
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

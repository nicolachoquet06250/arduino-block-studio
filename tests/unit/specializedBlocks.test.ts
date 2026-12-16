import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '~/stores/workspace'
import { useSimulatorStore } from '~/stores/simulator'
import { generateArduinoCode } from '~/services/arduinoCode'
import { builtinType, makeBuiltin } from '~/services/builtins'

beforeEach(() => setActivePinia(createPinia()))

describe('specialized Arduino blocks and switch nesting contract', () => {
  it('specialized blocks: switch accepts only case/default through add and move', () => {
    const w = useWorkspaceStore()
    const sw = w.addBlock('switch_control')!
    const invalid = w.addBlock('digital_write', { pin: 13 })
    expect(w.addBlock('digital_write', {}, sw)).toBeNull()
    expect(w.addBlock('variable', {}, sw)).toBeNull()
    expect(w.addBlock('state_branch', {}, sw)).toBeNull()
    expect(w.addBlock('switch_branch', {}, null)).toBeNull()
    expect(w.moveBlock(invalid!, sw)).toBe(false)
    const first = w.addBlock('switch_branch', { mode: 'case', value: 1 }, sw)!
    const fallback = w.addBlock('switch_branch', { mode: 'default' }, sw)!
    expect(w.moveBlock(invalid!, first)).toBe(true)
    expect(w.moveBlock(invalid!, sw)).toBe(false)
    expect(w.moveBlock(first, null)).toBe(false)
    expect(w.findBlock(sw)?.children.map(b=>b.id)).toEqual([first, fallback])
  })

  it('specialized blocks: state machines accept only state branches and allow actions within states', () => {
    const w=useWorkspaceStore()
    const machine=w.addBlock('state_machine',{initial:0})!
    expect(w.addBlock('digital_write',{},machine)).toBeNull()
    expect(w.addBlock('state_branch',{},null)).toBeNull()
    const state=w.addBlock('state_branch',{mode:'active',state:0},machine)!
    expect(w.addBlock('state_transition',{mode:'set',state:1},state)).toBeTruthy()
    expect(generateArduinoCode(w.blocks)).toContain('ab_stateChange((long)(1))')
  })

  it('specialized blocks: numeric conversions remain typed and evaluate deterministically', () => {
    const w=useWorkspaceStore(), s=useSimulatorStore()
    const modes = [['int',7],['long',7],['float',7.9],['double',7.9],['bool',1],['char',7],['byte',7]] as const
    for (const [mode, expected] of modes) {
      const b=makeBuiltin('type_converter',{mode,value:7.9})
      expect(builtinType(b)).toBe(mode)
      expect(s.readNumber(b)).toBe(expected)
      w.clearWorkspace()
      const id=w.addBlock('variable',{mode:'init',dataType:mode,name:'cast',value:0})!
      expect(w.updateField(id,'value',b)).toBe(true)
      expect(generateArduinoCode(w.blocks)).toContain('static_cast<'+mode+'>')
    }
  })

  it('specialized blocks: joystick modes and encoder polling reflect simulated inputs', () => {
    const w=useWorkspaceStore(), s=useSimulatorStore()
    s.joystickX=250; s.joystickY=750
    expect(s.readNumber(makeBuiltin('analog_joystick',{mode:'x'}))).toBe(250)
    expect(s.readNumber(makeBuiltin('analog_joystick',{mode:'y'}))).toBe(750)
    expect(s.readNumber(makeBuiltin('analog_joystick',{mode:'direction',deadzone:30}))).toBe(1)
    expect(s.readNumber(makeBuiltin('analog_joystick',{mode:'angle',deadzone:30}))).toBeGreaterThan(100)
    s.setDigitalInput(2,false)
    expect(s.readNumber(makeBuiltin('analog_joystick',{mode:'button',buttonPin:2}))).toBe(1)
    const encoder=w.addBlock('rotary_encoder',{mode:'position',pinA:2,pinB:3})!
    s.setDigitalInput(2,false); s.setDigitalInput(3,false)
    s.setDigitalInput(3,true)
    expect(s.encoderPosition).not.toBe(0)
    expect(s.readNumber(makeBuiltin('rotary_encoder',{mode:'position'}))).toBe(s.encoderPosition)
    w.updateField(encoder,'mode','reset')
    s.execute(w.findBlock(encoder)!)
    expect(s.encoderPosition).toBe(0)
  })

  it('specialized blocks: stepper setup movement and busy status remain nonblocking', () => {
    const w=useWorkspaceStore(),s=useSimulatorStore()
    const id=w.addBlock('stepper_motor',{mode:'forward',steps:200,stepPin:4,dirPin:5})!
    s.execute(w.findBlock(id)!)
    expect(s.stepperTarget).toBe(200)
    expect(s.readNumber(makeBuiltin('stepper_motor'))).toBe(1)
    w.updateField(id,'mode','stop')
    s.execute(w.findBlock(id)!)
    expect(s.readNumber(makeBuiltin('stepper_motor'))).toBe(0)
    const cpp=generateArduinoCode(w.blocks)
    expect(cpp).toContain('ab_stepperTick();')
    expect(cpp).toContain('ab_stepperTarget = ab_stepperPosition;')
    expect(cpp).not.toContain('delay(200);')
  })

  it('specialized blocks: NeoPixel modes expose a capped GRB framebuffer and show buffer', () => {
    const w=useWorkspaceStore(),s=useSimulatorStore()
    const id=w.addBlock('neopixel_strip',{mode:'begin',count:4})!
    s.execute(w.findBlock(id)!)
    expect(s.neoPixels).toHaveLength(4)
    w.updateField(id,'mode','pixel')
    w.updateField(id,'index',2)
    w.updateField(id,'red',150)
    w.updateField(id,'green',75)
    s.execute(w.findBlock(id)!)
    expect(s.neoPixels[2]).toEqual([150,75,0])
    w.updateField(id,'mode','show')
    s.execute(w.findBlock(id)!)
    expect(s.neoDisplayed[2]).toEqual([150,75,0])
    w.updateField(id,'mode','clear')
    s.execute(w.findBlock(id)!)
    expect(s.neoPixels[2]).toEqual([0,0,0])
    const cpp=generateArduinoCode(w.blocks)
    expect(cpp).toContain('void ab_wsShow()')
    expect(cpp).toContain('SPDR =')
  })

  it('specialized blocks: state machine transitions emit matching guarded C++', () => {
    const w=useWorkspaceStore(),s=useSimulatorStore()
    const id=w.addBlock('state_machine',{initial:2})!
    const branch=w.addBlock('state_branch',{mode:'active',state:2},id)!
    w.addBlock('state_transition',{mode:'set',state:3},branch)
    const once=w.addBlock('state_branch',{mode:'enter',state:3},id)!
    w.addBlock('digital_write',{pin:13,state:'HIGH'},once)
    s.initializeMachine(2)
    expect(s.selectMachineBranches(w.findBlock(id)!).map(b=>b.id)).toEqual([branch])
    s.transitionMachine(3)
    expect(s.selectMachineBranches(w.findBlock(id)!).map(b=>b.id)).toEqual([once])
    expect(s.machineState).toBe(3)
    const code=generateArduinoCode(w.blocks)
    expect(code).toContain('ab_transitionSnapshot')
    expect(code).toContain('ab_activeSnapshot == 2')
    expect(code).toContain('ab_stateChange((long)(3))')
  })

  it('specialized blocks: specialized codegen includes AVR helpers for all six families', () => {
    const w=useWorkspaceStore()
    for(const [key,mode] of [
      ['type_converter','int'],['analog_joystick','direction'],['rotary_encoder','position'],
      ['stepper_motor','setup'],['neopixel_strip','show'],['state_machine',null],['state_transition','set'],
    ] as const) expect(w.addBlock(key,mode?{mode}:{})).toBeTruthy()
    const cpp=generateArduinoCode(w.blocks)
    for(const fragment of ['float ab_joystick(', 'int32_t ab_encoder(', 'void ab_stepperTick()',
      'void ab_wsShow()', 'void ab_stateChange(', '#include <avr/io.h>', 'static_cast']) {
      if (fragment==='static_cast') continue // A converter only produces an expression when dropped.
      expect(cpp).toContain(fragment)
    }
    const v=w.addBlock('variable',{mode:'init',name:'converted',dataType:'int',value:0})!
    expect(w.updateField(v,'value',makeBuiltin('type_converter',{mode:'int',value:2.9}))).toBe(true)
    expect(generateArduinoCode(w.blocks)).toContain('static_cast<int>')
  })

  it('specialized blocks: every specialized mode can be instantiated and translated', () => {
    const w=useWorkspaceStore()
    const modes: Record<string,string[]> = {
      type_converter:['int','long','float','double','bool','char','byte'],
      analog_joystick:['x','y','direction','button','angle'],
      rotary_encoder:['position','direction','increment','reset'],
      stepper_motor:['setup','forward','backward','position','speed','stop','busy'],
      neopixel_strip:['begin','pixel','fill','brightness','show','clear','rainbow'],
      state_branch:['active','enter','exit'],state_transition:['set','reset','current'],
    }
    for(const [key, variants] of Object.entries(modes)) for(const mode of variants) {
      w.clearWorkspace()
      const parent=key==='state_branch'?w.addBlock('state_machine'):null
      const id=w.addBlock(key as keyof typeof import('#shared/data/blocks').blockDefinitions,{mode},parent)!
      expect(id,key+'/'+mode).toBeTruthy()
      expect(generateArduinoCode(w.blocks),key+'/'+mode).toContain('void loop()')
    }
  })
  it('specialized blocks: simulated NeoPixel modes and stepper commands remain consistent', () => {
    const w=useWorkspaceStore(), sim=useSimulatorStore()
    const pixel=w.addBlock('neopixel_strip',{mode:'begin',count:3})!
    sim.execute(w.findBlock(pixel)!)
    expect(sim.neoPixels).toHaveLength(3)
    for(const [mode,values] of [
      ['fill',{red:10,green:20,blue:30}],
      ['brightness',{brightness:128}],
      ['show',{}],
      ['rainbow',{}],
      ['clear',{}],
    ] as const) {
      expect(w.updateField(pixel,'mode',mode)).toBe(true)
      for(const [name,value] of Object.entries(values)) expect(w.updateField(pixel,name,value)).toBe(true)
      sim.execute(w.findBlock(pixel)!)
      expect(sim.neoPixels).toHaveLength(3)
    }
    expect(sim.neoDisplayed.every(rgb=>rgb.every(c=>c===0))).toBe(true)
    w.updateField(pixel,'mode','pixel')
    w.updateField(pixel,'index',99)
    sim.execute(w.findBlock(pixel)!)
    expect(sim.neoPixels).toHaveLength(3)
    const motor=w.addBlock('stepper_motor',{mode:'setup',speed:500})!
    sim.execute(w.findBlock(motor)!)
    expect(sim.stepperSpeed).toBe(500)
    w.updateField(motor,'mode','speed')
    w.updateField(motor,'speed',120)
    sim.execute(w.findBlock(motor)!)
    expect(sim.stepperSpeed).toBe(120)
    w.updateField(motor,'mode','position')
    w.updateField(motor,'steps',50)
    sim.execute(w.findBlock(motor)!)
    expect(sim.stepperTarget).toBe(50)
    w.updateField(motor,'mode','backward')
    w.updateField(motor,'steps',20)
    sim.execute(w.findBlock(motor)!)
    expect(sim.stepperTarget).toBe(-20)
    w.updateField(motor,'mode','forward')
    sim.execute(w.findBlock(motor)!)
    expect(sim.stepperTarget).toBe(20)
    expect(sim.readNumber(makeBuiltin('stepper_motor',{mode:'busy'}))).toBe(1)
    w.updateField(motor,'mode','stop')
    sim.execute(w.findBlock(motor)!)
    expect(sim.readNumber(makeBuiltin('stepper_motor',{mode:'busy'}))).toBe(0)
  })

  it('specialized blocks: joystick quadrant deadzone and type casts exercise value limits', () => {
    const sim=useSimulatorStore()
    const joy=(mode:string,deadzone=35)=>sim.readNumber(makeBuiltin('analog_joystick',{mode,deadzone,buttonPin:2}))
    sim.joystickX=512;sim.joystickY=512
    expect(joy('direction')).toBe(0)
    expect(joy('angle')).toBe(0)
    sim.joystickX=80;sim.joystickY=512
    expect(joy('direction')).toBe(1)
    sim.joystickX=900
    expect(joy('direction')).toBe(2)
    sim.joystickX=512;sim.joystickY=90
    expect(joy('direction')).toBe(3)
    sim.joystickY=920
    expect(joy('direction')).toBe(4)
    sim.setDigitalInput(2,true)
    expect(joy('button')).toBe(0)
    sim.setDigitalInput(2,false)
    expect(joy('button')).toBe(1)
    expect(sim.readNumber(makeBuiltin('type_converter',{mode:'byte',value:-1}))).toBe(255)
    expect(sim.readNumber(makeBuiltin('type_converter',{mode:'char',value:255}))).toBe(-1)
    expect(sim.readNumber(makeBuiltin('type_converter',{mode:'int',value:65535}))).toBe(-1)
    expect(sim.readNumber(makeBuiltin('type_converter',{mode:'bool',value:0}))).toBe(0)
    expect(sim.readNumber(makeBuiltin('type_converter',{mode:'float',value:2.5}))).toBe(2.5)
  })

  it('specialized blocks: machine entry exit transitions reset and repeated states', () => {
    const w=useWorkspaceStore(),sim=useSimulatorStore()
    const machine=w.addBlock('state_machine',{initial:4})!
    const running=w.addBlock('state_branch',{mode:'active',state:4},machine)!
    const leaving=w.addBlock('state_branch',{mode:'exit',state:4},machine)!
    const entering=w.addBlock('state_branch',{mode:'enter',state:5},machine)!
    const transition=w.addBlock('state_transition',{mode:'set',state:5})!
    sim.initializeMachine(4)
    expect(sim.selectMachineBranches(w.findBlock(machine)!).map(b=>b.id)).toContain(running)
    sim.execute(w.findBlock(transition)!)
    expect(sim.selectMachineBranches(w.findBlock(machine)!).map(b=>b.id)).toEqual([leaving,entering])
    expect(sim.selectMachineBranches(w.findBlock(machine)!)).toEqual([])
    sim.execute(w.findBlock(transition)!)
    expect(sim.machineState).toBe(5)
    expect(sim.machineChanged).toBe(false)
    w.updateField(transition,'mode','reset')
    sim.execute(w.findBlock(transition)!)
    expect(sim.machineState).toBe(4)
    expect(sim.selectMachineBranches(w.findBlock(machine)!).map(b=>b.id)).toContain(running)
    expect(sim.readNumber(makeBuiltin('state_transition',{mode:'current'}))).toBe(4)
  })

})

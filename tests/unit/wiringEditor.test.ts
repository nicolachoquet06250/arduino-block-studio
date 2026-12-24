import { useEditorAccessStore } from '~/stores/editorAccess'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createAvailableWiringDevice, createWiringDevice, wiringCatalog, type WiringDevice, normalizeWiring, boardPinPoint, wiringIssues, wiringDevicesFromBlocks, planWiringImport, connectorPins } from '~/services/wiringEditor'
import { useProjectsStore } from '~/stores/projects'
import { useWorkspaceStore } from '~/stores/workspace'
import { parseProjectFile } from '~/services/projects'

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()); useEditorAccessStore().setConnected('decouverte', false) })
describe('SPEC-64: modèle de câblage Arduino Uno', () => {
  it('valide les ports matériels, l’alimentation et les connexions importées', () => {
    expect(boardPinPoint('D13')?.y).toBeGreaterThan(boardPinPoint('D0')!.y)
    expect(boardPinPoint('A4')?.x).toBeGreaterThan(boardPinPoint('D2')!.x)
    expect(connectorPins('analog')).toEqual(['A0','A1','A2','A3','A4','A5'])
    const node=createWiringDevice('servo','node1',0)
    expect(normalizeWiring([node])).toEqual([node])
    const broken={...node,pins:{...node.pins,SIG:'A99'}}
    expect(() => normalizeWiring([broken])).toThrow('incompatibles')
    expect(() => normalizeWiring([node,node])).toThrow('invalide')

    for (const { type, connectors } of wiringCatalog) {
      const devices: WiringDevice[] = []
      const signals = connectors.filter(connector => connector.kind !== 'power' && connector.kind !== 'ground')
      for (let index = 0; index < 3; index++) {
        const device = createAvailableWiringDevice(type, type + '-' + index, devices)
        if (type === 'lcd' && index > 0) {
          expect(device).toBeNull()
          continue
        }
        expect(device).not.toBeNull()
        devices.push(device!)
      }
      expect(devices[0]?.pins).toEqual(Object.fromEntries(connectors.map(connector => [connector.name, connector.defaultPin])))
      const pins = devices.flatMap(device => signals.map(signal => device.pins[signal.name]))
      expect(new Set(pins).size).toBe(pins.length)
    }

  })
  it('repère le partage de broches entre périphériques ainsi que D0/D1', () => {
    const first=createWiringDevice('led','led1',0), second=createWiringDevice('buzzer','buzz2',1)
    second.pins.SIG='D13'
    expect(wiringIssues([first,second]).some(d=>d.title.includes('Broche partagée D13'))).toBe(true)
    first.pins.SIG='D0'
    expect(wiringIssues([first]).some(d=>d.title.includes('Port série réservé D0'))).toBe(true)
  })
  it('importe des périphériques compatibles depuis les blocs et évite les doublons', () => {
    const w=useWorkspaceStore()
    w.clearWorkspace()
    const loop=w.addBlock('loop')!
    w.addBlock('digital_write',{pin:13},loop)
    w.addBlock('digital_write',{pin:13},loop)
    w.addBlock('ultrasonic_distance',{trig:6,echo:7},loop)
    const found=wiringDevicesFromBlocks(w.blocks,[])
    expect(found.map(n=>n.type)).toEqual(['led','ultrasonic'])
    expect(found[0]?.pins.SIG).toBe('D13')
    expect(wiringDevicesFromBlocks(w.blocks,found)).toEqual([])

    w.addBlock('ultrasonic_distance',{trig:6,echo:7},loop)
    const led = createWiringDevice('led', 'manual-led', 0)
    expect(planWiringImport(w.blocks, [led]).devices.map(node => node.type)).toEqual(['ultrasonic'])
    const manual = createWiringDevice('buzzer', 'manual', 0)
    manual.pins.SIG = 'D9'
    const plan = planWiringImport(w.blocks, [manual])
    expect(plan.errors).toEqual([])
    expect(plan.devices.map(node => node.pins)).toEqual([
      { SIG: 'D13', GND: 'GND' },
      { TRIG: 'D6', ECHO: 'D7', '5V': '5V', GND: 'GND' },
    ])
    expect(planWiringImport(w.blocks, [manual, ...plan.devices])).toEqual({ devices: [], errors: [] })

    w.clearWorkspace()
    for (let index = 0; index < 3; index++) w.addBlock('digital_read', { pin: 8 })
    expect(planWiringImport(w.blocks, []).devices.map(node => node.pins.SIG)).toEqual(['D8'])

    w.clearWorkspace()
    for (let index = 0; index < 4; index++) w.addBlock('digital_write', { pin: 13 })
    w.addBlock('digital_write', { pin: 9 })
    w.addBlock('analog_write', { pin: 9 })
    const leds = planWiringImport(w.blocks, [])
    expect(leds.devices.map(node => node.pins.SIG)).toEqual(['D13', 'D9'])
    expect(leds.errors).toEqual([])


    w.clearWorkspace()
    w.addBlock('lcd_i2c')
    w.addBlock('lcd_i2c')
    const fixed = planWiringImport(w.blocks, [])
    expect(fixed.devices.map(node => node.pins)).toEqual([{ SDA: 'A4', SCL: 'A5', '5V': '5V', GND: 'GND' }])
    expect(fixed.errors).toEqual([])

    w.clearWorkspace()
    const blockedPins = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13].map(pin => {
      const device = createWiringDevice('button', 'manual-' + pin, 0)
      device.pins.SIG = 'D' + pin
      return device
    })
    w.addBlock('ultrasonic_distance', { trig: 6, echo: 7 })
    w.addBlock('digital_read', { pin: 7 })
    const partial = planWiringImport(w.blocks, blockedPins)
    expect(partial.errors).toEqual([expect.stringContaining('HC-SR04')])
    expect(partial.devices.map(node => node.pins.SIG)).toEqual(['D7'])

  })
  it('stocke le schéma dans chaque projet, l’exporte et recharge un projet historique sans schéma', () => {
    const p=useProjectsStore()
    expect(p.initialize()).toBe(true)
    const id=p.addWiringDevice('led')!
    expect(p.setWiringPin(id,'SIG','D3')).toBe(true)
    expect(p.moveWiringDevice(id,120,155)).toBe(true)
    const exported=p.exportCurrent()!
    expect(parseProjectFile(exported).wiring?.find(device => device.id === id)?.pins.SIG).toBe('D3')
    expect(p.createProject('Nouveau circuit')).toBe(true)
    expect(p.wiringDevices).toEqual([])
    expect(p.importProject(exported)).toBe(true)
    expect(p.wiringDevices.find(device => device.id === id)?.x).toBe(120)
    const old=JSON.parse(exported) as {project:Record<string,unknown>}
    delete old.project.wiring
    expect(parseProjectFile(JSON.stringify(old)).wiring).toBeUndefined()
  })
  it('répercute une broche de schéma sur un bloc existant lié', () => {
    const w=useWorkspaceStore()
    const p=useProjectsStore()
    p.initialize()
    w.clearWorkspace()
    const blockId=w.addBlock('servo_write',{pin:9})!
    const duplicateId = w.addBlock('servo_write', { pin: 9 })!
    const before = JSON.stringify(w.blocks)
    expect(p.syncWiringFromBlocks()).toEqual({ added: 1, errors: [] })
    expect(w.findBlock(blockId)?.fields.pin).toBe(9)
    expect(w.findBlock(duplicateId)?.fields.pin).toBe(9)
    expect(p.syncWiringFromBlocks()).toEqual({ added: 0, errors: [] })
    expect(JSON.stringify(w.blocks)).toBe(before)
    const device=p.wiringDevices.find(n=>n.linkedBlockId===blockId)!
    expect(device.type).toBe('servo')
    expect(p.setWiringPin(device.id,'SIG','D5')).toBe(true)
    expect(w.findBlock(blockId)?.fields.pin).toBe(5)
    expect(p.setWiringPin(device.id,'SIG','A99')).toBe(false)
    expect(w.findBlock(blockId)?.fields.pin).toBe(5)
  })
})

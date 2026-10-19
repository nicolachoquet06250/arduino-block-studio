import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createWiringDevice, normalizeWiring, boardPinPoint, wiringIssues, wiringDevicesFromBlocks, connectorPins } from '@/services/wiringEditor'
import { useProjectsStore } from '@/stores/projects'
import { useWorkspaceStore } from '@/stores/workspace'
import { parseProjectFile } from '@/services/projects'

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })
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
    expect(p.syncWiringFromBlocks()).toBe(1)
    const device=p.wiringDevices.find(n=>n.linkedBlockId===blockId)!
    expect(device.type).toBe('servo')
    expect(p.setWiringPin(device.id,'SIG','D6')).toBe(true)
    expect(w.findBlock(blockId)?.fields.pin).toBe(6)
    expect(p.setWiringPin(device.id,'SIG','A99')).toBe(false)
    expect(w.findBlock(blockId)?.fields.pin).toBe(6)
  })
})

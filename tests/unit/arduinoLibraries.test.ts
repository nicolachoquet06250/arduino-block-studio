import { useEditorAccessStore } from '~/stores/editorAccess'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { arduinoLibraries, normalizeArduinoLibraries, libraryHeaders } from '~/services/arduinoLibraries'
import { useProjectsStore } from '~/stores/projects'
import { useWorkspaceStore } from '~/stores/workspace'
import { generateArduinoCode } from '~/services/arduinoCode'
import { generateBlockCodeMap } from '~/services/codeMap'
import { parseProjectFile } from '~/services/projects'

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()); useEditorAccessStore().setConnected('decouverte', false) })
describe('SPEC-63: bibliothèques AVR disponibles', () => {
  it('expose un catalogue limité aux bibliothèques connues et refuse les ids arbitraires', () => {
    expect(arduinoLibraries.map(lib => lib.id)).toEqual(['wire','servo','ledcontrol','math'])
    expect(normalizeArduinoLibraries(['wire','math'])).toEqual(['wire','math'])
    expect(() => normalizeArduinoLibraries(['network-secret'])).toThrow('invalides')
    expect(() => normalizeArduinoLibraries(['wire','wire'])).toThrow('invalides')
  })
  it('ajoute les includes demandés sans modifier le code C++ du projet non équipé', () => {
    const w=useWorkspaceStore()
    w.clearWorkspace()
    w.addBlock('delay',{ms:200})
    const initial=generateArduinoCode(w.blocks)
    const linked=generateArduinoCode(w.blocks,false,['wire','servo','wire'])
    expect(initial).not.toContain('#include <Wire.h>')
    expect(linked.match(/#include <Wire.h>/g)).toHaveLength(1)
    expect(linked).toContain('#include <Servo.h>')
    expect(generateBlockCodeMap(w.blocks,['wire']).code).toBe(generateArduinoCode(w.blocks,false,['wire']))
    expect(libraryHeaders(['math'])).toEqual(['#include <math.h>'])
  })
  it('mémorise des sélections isolées par projet, y compris export et import', () => {
    const p=useProjectsStore()
    expect(p.initialize()).toBe(true)
    expect(p.toggleLibrary('wire')).toBe(true)
    expect(p.selectedLibraries).toEqual(['wire'])
    const old=p.activeProjectId!
    const exported=p.exportCurrent()!
    expect(parseProjectFile(exported).libraries).toEqual(['wire'])
    expect(p.createProject('Autre')).toBe(true)
    expect(p.selectedLibraries).toEqual([])
    expect(p.selectProject(old)).toBe(true)
    expect(p.selectedLibraries).toEqual(['wire'])
    expect(p.importProject(exported)).toBe(true)
    expect(p.selectedLibraries).toEqual(['wire'])
  })
  it('charge les anciens projets sans bibliothèques et rejette un import malformé', () => {
    const p=useProjectsStore()
    p.initialize()
    const json=JSON.parse(p.exportCurrent()!) as {project: {libraries?: unknown}}
    delete json.project.libraries
    expect(parseProjectFile(JSON.stringify(json)).libraries).toBeUndefined()
    json.project.libraries=['wire','bad']
    expect(() => parseProjectFile(JSON.stringify(json))).toThrow('invalides')
  })
})

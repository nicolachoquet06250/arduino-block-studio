import { describe, expect, it } from 'vitest'
import {
  MONITOR_WIDTH, MONITOR_HEIGHT, EDITOR_WIDTH, DEBUG_WIDTH,
  monitorArea, monitorPointFromUv, dropIndex,
} from '../../vr/src/monitorLayout'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('éditeur sur la dalle incurvée FBX', () => {
  it('réserve exactement les deux tiers de la largeur au workspace et un tiers au débogage', () => {
    expect(EDITOR_WIDTH * 3).toBe(MONITOR_WIDTH * 2)
    expect(DEBUG_WIDTH * 3).toBe(MONITOR_WIDTH)
    expect(MONITOR_WIDTH / MONITOR_HEIGHT).toBeGreaterThan(2.8)
    expect(monitorArea({ x: EDITOR_WIDTH - 1, y: 20 })).toBe('editor')
    expect(monitorArea({ x: EDITOR_WIDTH, y: 20 })).toBe('debug')
  })

  it('convertit les coordonnées UV, y inversé et bords bornés, indépendamment de la courbure', () => {
    expect(monitorPointFromUv({ x: 0, y: 1 })).toEqual({ x: 0, y: 0 })
    expect(monitorPointFromUv({ x: 1, y: 0 })).toEqual({ x: MONITOR_WIDTH, y: MONITOR_HEIGHT })
    expect(monitorPointFromUv({ x: 2, y: -1 })).toEqual({ x: MONITOR_WIDTH, y: MONITOR_HEIGHT })
    expect(monitorPointFromUv({ x: 0.5, y: 0.5 })).toEqual({ x: MONITOR_WIDTH / 2, y: MONITOR_HEIGHT / 2 })
    expect(dropIndex(80, 50, 60, 4)).toBe(1)
    expect(dropIndex(-100, 50, 60, 4)).toBe(0)
    expect(dropIndex(10000, 50, 60, 4)).toBe(4)
  })

  it('affiche l’UI directement sur le mesh d’origine et utilise les stores du flat', () => {
    const monitor = readFileSync(resolve('vr/src/monitorEditor.ts'), 'utf8')
    const main = readFileSync(resolve('vr/src/main.ts'), 'utf8')
    expect(monitor).toContain('root.traverse(object =>')
    expect(monitor).toContain('this.mesh.material = value ? this.material : this.previousMaterial')
    expect(monitor).toContain('monitorPointFromUv(hit.uv)')
    expect(monitor).toContain("this.world.renderer.xr.getController(index)")
    expect(monitor).toContain('controller.addEventListener(\'selectstart\'')
    expect(monitor).toContain('this.input.focus()')
    expect(monitor).toContain('this.openedDropdown = zone')
    expect(monitor).toContain('this.workspace.addBlock')
    expect(monitor).toContain('this.workspace.moveBlock')
    expect(monitor).toContain('this.workspace.updateField')
    expect(monitor).toContain('generateArduinoCode(this.workspace.blocks')
    expect(main).toContain('new CurvedMonitorEditor(')
  })
})

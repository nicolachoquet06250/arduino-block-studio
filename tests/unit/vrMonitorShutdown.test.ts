import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  CRT_SHUTDOWN_DURATION_MS, CRT_SHUTDOWN_MAP_FRAGMENT, crtShutdownProgress,
} from '../../vr/src/monitorShutdown'

const read = (path: string) => readFileSync(resolve(path), 'utf8')

describe('extinction cathodique du moniteur incurvé PC et Quest', () => {
  it('éteint le moniteur sur PC et Quest via le même shader et restaure le verre noir', () => {
    expect(CRT_SHUTDOWN_DURATION_MS).toBeGreaterThanOrEqual(280)
    expect(CRT_SHUTDOWN_DURATION_MS).toBeLessThanOrEqual(600)
    expect(crtShutdownProgress(0)).toBe(0)
    expect(crtShutdownProgress(CRT_SHUTDOWN_DURATION_MS / 2)).toBe(0.5)
    expect(crtShutdownProgress(CRT_SHUTDOWN_DURATION_MS)).toBe(1)
    expect(crtShutdownProgress(CRT_SHUTDOWN_DURATION_MS + 100)).toBe(1)
    expect(crtShutdownProgress(-20)).toBe(0)
    expect(crtShutdownProgress(Infinity)).toBe(0)
    expect(crtShutdownProgress(NaN)).toBe(0)

    // Vertical shrink, then horizontal phosphor beam, then black.
    expect(CRT_SHUTDOWN_MAP_FRAGMENT).toContain('float crtHeight')
    expect(CRT_SHUTDOWN_MAP_FRAGMENT).toContain('float crtWidth')
    expect(CRT_SHUTDOWN_MAP_FRAGMENT).toContain('vec2 crtCompressedUv')
    expect(CRT_SHUTDOWN_MAP_FRAGMENT).toContain('float crtBeam')
    expect(CRT_SHUTDOWN_MAP_FRAGMENT).toContain('vec3 crtLight')
    expect(CRT_SHUTDOWN_MAP_FRAGMENT).toContain('float crtEnd')
    expect(CRT_SHUTDOWN_MAP_FRAGMENT).toContain('diffuseColor.rgb =')
    expect(CRT_SHUTDOWN_MAP_FRAGMENT).toContain('vMapUv')
    expect(CRT_SHUTDOWN_MAP_FRAGMENT).toContain('texture2D(map, crtCompressedUv)')

    const editor = read('vr/src/monitorEditor.ts')
    const main = read('vr/src/main.ts')
    expect(editor).toContain('this.material.onBeforeCompile = shader =>')
    expect(editor).toContain('shader.uniforms.uCrtShutdown = this.shutdownUniform')
    expect(editor).toContain('.replace(\'#include <map_fragment>\', CRT_SHUTDOWN_MAP_FRAGMENT)')
    expect(editor).toContain('this.advanceShutdown(performance.now())')
    expect(editor).toContain('this.stopXRFrame = this.world.onXRFrame(() =>')
    expect(editor).toContain('window.requestAnimationFrame(this.animateShutdown)')
    expect(editor).toContain('this.mesh.material = this.previousMaterial')
    expect(editor).toContain('this.cancelShutdown()')
    expect(editor).toContain('if (this.shuttingDown) return')
    expect(editor).toContain('this.active = false // instantly disable mouse/touch/XR editor hitboxes')
    expect(main).toContain('monitorEditor?.shutdown()')
    expect(main).toContain('monitorEditor?.setVisible(true)')
    // No HTML overlay or Pointer Lock release when hiding blocks.
    const handler = main.split("button('Masquer les blocs',")[1]?.split("}, 'teal'")[0]
    expect(handler).toContain('monitorEditor?.shutdown()')
    expect(handler).not.toContain('exitPointerLock')
  })
})

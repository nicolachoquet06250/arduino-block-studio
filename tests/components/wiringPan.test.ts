import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import WiringEditor from '@/components/WiringEditor.vue'
import { useProjectsStore } from '@/stores/projects'

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })

describe('SPEC-64: navigation de la grille', () => {
  it('déplace la vue en glissant le fond et conserve les coordonnées du circuit', async () => {
    const projects = useProjectsStore()
    projects.initialize()
    const id = projects.addWiringDevice('button')!
    const original = { ...projects.wiringDevices.find(device => device.id === id)! }
    const editor = mount(WiringEditor)
    const canvas = editor.find('#wiring-canvas')
    vi.spyOn(canvas.element, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: 0, width: 850, height: 480, top: 0, left: 0, right: 850, bottom: 480, toJSON: () => ({}),
    })
    expect(canvas.attributes('viewBox')).toBe('0 0 850 480')
    await canvas.trigger('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 100, clientY: 150 })
    await canvas.trigger('pointermove', { pointerId: 1, pointerType: 'mouse', clientX: 170, clientY: 180 })
    await canvas.trigger('pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 170, clientY: 180 })
    expect(canvas.attributes('viewBox')).toBe('-70 -30 850 480')
    expect(projects.wiringDevices.find(device => device.id === id)?.x).toBe(original.x)
    expect(projects.wiringDevices.find(device => device.id === id)?.y).toBe(original.y)
    editor.unmount()
  })
  it('active le déplacement tactile après un appui long', async () => {
    vi.useFakeTimers()
    try {
      const projects = useProjectsStore()
      projects.initialize()
      const editor = mount(WiringEditor)
      const canvas = editor.find('#wiring-canvas')
      vi.spyOn(canvas.element, 'getBoundingClientRect').mockReturnValue({
        x: 0, y: 0, width: 850, height: 480, top: 0, left: 0, right: 850, bottom: 480, toJSON: () => ({}),
      })
      await canvas.trigger('pointerdown', { pointerId: 3, pointerType: 'touch', clientX: 100, clientY: 100 })
      vi.advanceTimersByTime(400)
      await canvas.trigger('pointermove', { pointerId: 3, pointerType: 'touch', clientX: 140, clientY: 100 })
      expect(canvas.attributes('viewBox')).toBe('-40 0 850 480')
      await canvas.trigger('pointerup', { pointerId: 3, pointerType: 'touch' })
      editor.unmount()
    } finally {
      vi.useRealTimers()
    }
  })

})

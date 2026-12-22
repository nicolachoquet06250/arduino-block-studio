import './nuxtAutoImport'
import { createPinia } from 'pinia'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Editor from '~/pages/editor.vue'
import { useProjectsStore } from '~/stores/projects'

it('COMP-EDITOR-LINK: resolves cloud project links after sign-in and keeps teacher copies isolated', async () => {
  const initialUrl = window.location.href
  try {
    for (const [query, signedIn, personalId, classId] of [
      ['projet=42', true, 42, null],
      ['projet=42&projetClasse=13', true, null, 13],
      ['projet=42', false, null, null],
      ['projet=7.5', true, null, null],
      ['projet=0', true, null, null],
      ['projet=9007199254740992', true, null, null],
    ] as const) {
      window.history.replaceState({}, '', '/editor/?' + query)
      const pinia = createPinia()
      const projects = useProjectsStore(pinia)
      let finishSession!: () => void
      vi.spyOn(projects, 'initCloud').mockImplementation(() => new Promise(resolve => {
        finishSession = () => {
          if (signedIn) projects.cloudUser = { id: 1, displayName: 'Test' }
          resolve()
        }
      }))
      const personal = vi.spyOn(projects, 'openCloudProject').mockResolvedValue(true)
      const teacher = vi.spyOn(projects, 'openClassProjectCopy').mockResolvedValue(true)
      const editor = shallowMount(Editor, { global: { plugins: [pinia] } })
      await editor.vm.$nextTick()
      expect(personal).not.toHaveBeenCalled()
      expect(teacher).not.toHaveBeenCalled()
      finishSession()
      await flushPromises()
      expect(personal.mock.calls, query).toEqual(personalId ? [[personalId]] : [])
      expect(teacher.mock.calls, query).toEqual(classId ? [[classId]] : [])
      editor.unmount()
    }
  } finally {
    window.history.replaceState({}, '', initialUrl)
  }
})

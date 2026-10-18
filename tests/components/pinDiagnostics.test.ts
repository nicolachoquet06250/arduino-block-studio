import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import WorkspaceCanvas from '@/components/WorkspaceCanvas.vue'
import PinDiagnostics from '@/components/PinDiagnostics.vue'
import { useWorkspaceStore } from '@/stores/workspace'
import { useUiStore } from '@/stores/ui'

beforeEach(() => setActivePinia(createPinia()))
describe('SPEC-60: diagnostics de broches dans l’éditeur', () => {
  it('ouvre les diagnostics et navigue vers les blocs incriminés', async () => {
    const w=useWorkspaceStore(), ui=useUiStore()
    w.addBlock('servo_write',{pin:9})
    w.addBlock('digital_write',{pin:9})
    const canvas=mount(WorkspaceCanvas)
    const dialog=mount(PinDiagnostics)
    expect(canvas.find('#btn-pin-diagnostics').text()).toContain('Broches')
    await canvas.find('#btn-pin-diagnostics').trigger('click')
    expect(dialog.find('[role="dialog"]').exists()).toBe(true)
    expect(dialog.text()).toContain('Conflit de broche D9')
    expect(dialog.find('[data-issue-severity="error"]').exists()).toBe(true)
    await dialog.findAll('button').find(b=>b.text().includes('Voir le bloc'))!.trigger('click')
    expect(ui.pinDiagnosticsOpen).toBe(false)
    canvas.unmount()
    dialog.unmount()
  })
})

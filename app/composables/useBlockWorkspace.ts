import { inject, provide, reactive, watchEffect, type InjectionKey } from 'vue'
import { createWorkspace, useWorkspaceStore } from '~/stores/workspace'
import type { Block } from '#shared/types/blocks'

// Les fonctions, paramètres et symboles d’une miniature appartiennent à son projet.
function isolatedWorkspace() {
  return reactive(createWorkspace())
}
const previewKey: InjectionKey<ReturnType<typeof isolatedWorkspace>> = Symbol('projectPreview')

export function provideBlockPreview(blocks: () => Block[]) {
  const workspace = isolatedWorkspace()
  watchEffect(() => { workspace.blocks = blocks() })
  provide(previewKey, workspace)
}

export function useBlockWorkspace() {
  return inject(previewKey, null) ?? useWorkspaceStore()
}

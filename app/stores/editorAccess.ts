import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { editorRightsFor, type EditorRights } from '#shared/saas/editorRights'
import type { PlanCode } from '#shared/saas/plans'

// Accès éditeur (demande Nicolas 2026-12-17) : déconnecté = mode démo
// systématique, connecté = droits du plan réel. L'état démarre en démo
// non résolu (fermé par défaut) : compilation et téléversement restent
// désactivés tant que la session serveur n'a pas prouvé la connexion et
// le plan (projects.initCloud). Aucun droit n'est décidé par le navigateur.
export const useEditorAccessStore = defineStore('editorAccess', () => {
  const resolved = ref(false)
  const connected = ref(false)
  const planCode = ref<PlanCode | null>(null)
  const isOwner = ref(false)
  const displayName = ref('')
  // Droits renvoyés par le serveur (session) quand ils sont disponibles :
  // ils priment sur le calcul local, qui reste le repli hors session.
  const serverRights = ref<EditorRights | null>(null)

  const rights = computed<EditorRights>(() =>
    serverRights.value ?? editorRightsFor(connected.value ? planCode.value : null, isOwner.value))
  const demo = computed(() => rights.value.kind === 'demo')

  function setDemo() {
    resolved.value = true
    connected.value = false
    planCode.value = null
    isOwner.value = false
    displayName.value = ''
    serverRights.value = null
  }
  function setConnected(plan: PlanCode | null, owner: boolean, name = '', rightsFromServer?: EditorRights | null) {
    resolved.value = true
    connected.value = true
    planCode.value = plan
    isOwner.value = owner
    displayName.value = name
    serverRights.value = rightsFromServer ?? null
  }

  return { resolved, connected, planCode, isOwner, displayName, rights, demo, setDemo, setConnected }
})

import { describe, expect, it } from 'vitest'
import { DEMO_EDITOR_MESSAGE, editorRightsFor } from '#shared/saas/editorRights'

describe('droits éditeur par connexion et plan', () => {
  it('UNIT-DEMO-01: déconnecté = démo sans compilation, téléversement, cloud ni import', () => {
    const rights = editorRightsFor(null)
    expect(rights.kind).toBe('demo')
    expect(rights.compile).toBe(false)
    expect(rights.upload).toBe(false)
    expect(rights.cloud).toBe(false)
    expect(rights.maxCloudProjects).toBe(0)
    expect(rights.importSketch).toBe(false)
    expect(rights.sharing).toBe(false)
    expect(rights.classes).toBe(false)
    expect(DEMO_EDITOR_MESSAGE).toMatch(/compilation et le téléversement sont désactivés/)
    expect(DEMO_EDITOR_MESSAGE).toMatch(/Créez un compte ou connectez-vous/)
  })

  it('UNIT-DEMO-02: Découverte connecté compile et téléverse, cloud limité, import et partage réservés Maker+', () => {
    const rights = editorRightsFor('decouverte')
    expect(rights).toMatchObject({
      kind: 'decouverte', compile: true, upload: true, cloud: true,
      maxCloudProjects: 3, importSketch: false, sharing: false, classes: false,
    })
  })

  it('UNIT-DEMO-03: Maker illimité avec import et partage, sans classes', () => {
    expect(editorRightsFor('maker')).toMatchObject({
      kind: 'maker', compile: true, upload: true, cloud: true,
      maxCloudProjects: null, importSketch: true, sharing: true, classes: false,
    })
  })

  it('UNIT-DEMO-04: Classe & Pro ajoute les classes, propriétaire illimité', () => {
    expect(editorRightsFor('classe_pro')).toMatchObject({
      kind: 'classe_pro', compile: true, upload: true, cloud: true,
      maxCloudProjects: null, importSketch: true, sharing: true, classes: true,
    })
    expect(editorRightsFor('decouverte', true)).toMatchObject({
      kind: 'proprietaire', compile: true, upload: true, cloud: true,
      maxCloudProjects: null, importSketch: true, sharing: true, classes: true,
      maxHistoryVersions: null,
    })
  })
})

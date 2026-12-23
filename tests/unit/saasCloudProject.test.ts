import { describe, expect, it } from 'vitest'
import {
  CLOUD_SYNC_LABELS, cloudContentError, cloudLimitReached, decodeCloudProject,
  encodeCloudProject, planLocalImport,
} from '#shared/saas/cloudProject'

// SPEC-79 : enveloppe cloud versionnée, limites de plan, import sans perte.
describe('contenu cloud des projets éditeur', () => {
  it('encode puis décode blocs, fonction active, bibliothèques, câblage et localId', () => {
    const content = {
      name: 'Feu tricolore', blocks: [{ id: 'a', key: 'setup', parentId: null, fields: {}, children: [] }],
      activeFunctionId: null, libraries: ['servo'], wiring: [{ id: 'w1' }], localId: 'local-1', updatedAt: 42,
    }
    expect(decodeCloudProject(encodeCloudProject(content), 'autre')).toEqual(content)
  })
  it('lit les anciens projets dashboard (tableau de blocs nu) et les valeurs absentes', () => {
    expect(decodeCloudProject([], 'Ancien')).toEqual({ name: 'Ancien', blocks: [], activeFunctionId: null })
    expect(decodeCloudProject(null, 'Vide').blocks).toEqual([])
    expect(decodeCloudProject('nimporte', 'Vide').name).toBe('Vide')
  })
  it('rejette les contenus invalides ou trop volumineux avant écriture serveur', () => {
    expect(cloudContentError(null)).toBeTruthy()
    expect(cloudContentError({ name: 'x' })).toBeTruthy()
    expect(cloudContentError({ blocks: [], libraries: 'servo' })).toBeTruthy()
    const many = Array.from({ length: 2001 }, (_, i) => ({ id: String(i), children: [] }))
    expect(cloudContentError({ blocks: many })).toMatch(/2000/)
    expect(cloudContentError({ blocks: [{ id: 'a', children: [] }] })).toBeNull()
  })
  it('applique la limite de plan, illimitée quand max est null (propriétaire, Maker)', () => {
    expect(cloudLimitReached(3, 3)).toBe(true)
    expect(cloudLimitReached(2, 3)).toBe(false)
    expect(cloudLimitReached(999, null)).toBe(false)
    expect(cloudLimitReached(999, undefined)).toBe(false)
  })
  it('planifie l’import local jusqu’à la limite, le reste reste local', () => {
    const items = ['a', 'b', 'c', 'd']
    expect(planLocalImport(items, 1, 3)).toEqual({ toImport: ['a', 'b'], skipped: ['c', 'd'] })
    expect(planLocalImport(items, 3, 3)).toEqual({ toImport: [], skipped: items })
    expect(planLocalImport(items, 50, null)).toEqual({ toImport: items, skipped: [] })
  })
  it('libelle chaque état de synchronisation pour l’indicateur éditeur', () => {
    expect(CLOUD_SYNC_LABELS.enregistre).toMatch(/cloud/i)
    expect(CLOUD_SYNC_LABELS['hors-ligne']).toMatch(/locale/i)
    expect(CLOUD_SYNC_LABELS.demo).toMatch(/démo/i)
    expect(CLOUD_SYNC_LABELS.demo).toMatch(/sans sauvegarde/i)
    expect(CLOUD_SYNC_LABELS.local).toBe('Sur cet appareil uniquement')
    expect(Object.keys(CLOUD_SYNC_LABELS)).toHaveLength(7)
  })
})

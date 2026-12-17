// Droits d'éditeur par état de connexion et par plan (SPEC-68/73/79,
// demande Nicolas 2026-12-17) : déconnecté = mode démo systématique
// (blocs, câblage et simulateur utilisables ; compilation, téléversement,
// cloud et import .ino/.hex désactivés). Connecté, les droits suivent le
// plan réel décidé côté serveur : Découverte compile et téléverse avec un
// cloud limité, Maker ajoute cloud illimité, import .ino/.hex et partage,
// Classe & Pro ajoute les classes. Le propriétaire est illimité.
// Source de vérité partagée client/serveur : le navigateur affiche, le
// serveur revérifie (session, limites cloud, partage, classes).
import { planByCode, type PlanCode } from './plans'

export type EditorAccessKind = 'demo' | PlanCode | 'proprietaire'

export interface EditorRights {
  kind: EditorAccessKind
  /** Libellé affiché dans l'éditeur (« Mode démo », « Découverte »…). */
  label: string
  compile: boolean
  upload: boolean
  cloud: boolean
  /** Plafond de projets cloud ; null = illimité, 0 = aucun (démo). */
  maxCloudProjects: number | null
  /** Import .ino/.hex à la création de projet (grille tarifaire : Maker+). */
  importSketch: boolean
  sharing: boolean
  classes: boolean
  maxHistoryVersions: number | null
}

export const DEMO_EDITOR_MESSAGE =
  'Mode démo : la compilation et le téléversement sont désactivés. ' +
  'Créez un compte ou connectez-vous pour les activer.'

export function editorRightsFor(
  planCode: string | null | undefined,
  isOwner = false,
): EditorRights {
  if (isOwner) {
    return {
      kind: 'proprietaire', label: 'Propriétaire',
      compile: true, upload: true, cloud: true, maxCloudProjects: null,
      importSketch: true, sharing: true, classes: true, maxHistoryVersions: null,
    }
  }
  if (!planCode) {
    return {
      kind: 'demo', label: 'Mode démo',
      compile: false, upload: false, cloud: false, maxCloudProjects: 0,
      importSketch: false, sharing: false, classes: false, maxHistoryVersions: 0,
    }
  }
  const plan = planByCode(planCode)
  const paid = plan.code === 'maker' || plan.code === 'classe_pro'
  return {
    kind: plan.code, label: plan.name,
    compile: true, upload: true, cloud: true,
    maxCloudProjects: plan.maxCloudProjects,
    importSketch: paid,
    sharing: plan.sharingEnabled,
    classes: plan.classesEnabled,
    maxHistoryVersions: plan.maxHistoryVersions,
  }
}

import { parseHex } from '~/services/hexImport'
import { parseIno } from '~/services/inoImport'
import type { CloudProjectContent } from '#shared/saas/cloudProject'

/**
 * Reconstruction d'un fichier `.ino` / `.hex` importé depuis le dashboard
 * (demande Nicolas 2026-12-18) : un seul champ fichier, routage par
 * extension, et erreur claire — sans aucun projet partiel — quand la
 * décompilation (.hex) ou la reconstitution du code en blocs (.ino)
 * n'aboutit pas intégralement. Fonction pure : aucun appel réseau, la
 * création du projet cloud n'a lieu qu'après un succès complet.
 */
export type SketchImportReconstruction =
  | { ok: true; kind: 'ino' | 'hex'; name: string; blockCount: number; warnings: string[]; content: CloudProjectContent }
  | { ok: false; error: string }

export const SKETCH_IMPORT_MAX_BYTES = 2 * 1024 * 1024

const LIBRARY_BY_HEADER: Record<string, string> = {
  'Servo.h': 'servo', 'LedControl.h': 'ledcontrol', 'Wire.h': 'wire', 'math.h': 'math',
}

function projectName(fileName: string): string {
  return fileName.replace(/\.[^.]*$/, '').trim().slice(0, 80) || 'Projet importé'
}

export function reconstructSketchImport(fileName: string, source: string): SketchImportReconstruction {
  const extension = fileName.toLowerCase().match(/\.[^.]+$/)?.[0] ?? ''
  if (extension !== '.ino' && extension !== '.hex') {
    return {
      ok: false,
      error: extension
        ? `Extension non supportée : « ${extension} ». Choisissez un fichier .ino ou .hex. Aucun projet n'a été créé.`
        : 'Extension non supportée : le fichier doit porter l’extension .ino ou .hex. Aucun projet n’a été créé.',
    }
  }
  if (extension === '.hex') {
    const result = parseHex(source)
    if (!result.ok || !result.project) {
      return {
        ok: false,
        error: `Décompilation impossible : le firmware « ${fileName} » n'a pas pu être décompilé en blocs. ${result.error ?? 'Le modèle de blocs est introuvable ou illisible.'} Aucun projet n'a été créé.`,
      }
    }
    const name = (result.project.name || projectName(fileName)).slice(0, 80)
    return {
      ok: true, kind: 'hex', name, blockCount: result.blockCount ?? result.project.blocks.length, warnings: [],
      content: {
        name, blocks: result.project.blocks, activeFunctionId: result.project.activeFunctionId,
        ...(result.project.libraries?.length ? { libraries: [...result.project.libraries] } : {}),
        ...(result.project.wiring?.length ? { wiring: result.project.wiring } : {}),
      },
    }
  }
  const report = parseIno(source)
  if (report.error) {
    return {
      ok: false,
      error: `Reconstitution impossible : le code de « ${fileName} » n'a pas pu être reconstitué en blocs. ${report.error} Aucun projet n'a été créé.`,
    }
  }
  if (report.untranslated.length) {
    const details = report.untranslated.slice(0, 5)
      .map(entry => `ligne ${entry.line} : ${entry.source} (${entry.reason})`).join(' ; ')
    return {
      ok: false,
      error: `Code non reconstitué intégralement : ${report.untranslated.length} ligne(s) de « ${fileName} » n'ont pas pu être traduites en blocs (${details}${report.untranslated.length > 5 ? ' ; …' : ''}). Aucun projet partiel n'a été créé : corrigez ou retirez ces lignes, puis réessayez.`,
    }
  }
  if (!report.blocks.length || report.translatedCount === 0) {
    return {
      ok: false,
      error: `Reconstitution impossible : aucun bloc n'a pu être reconstruit depuis « ${fileName} ». Vérifiez que le sketch contient bien setup() et loop(). Aucun projet n'a été créé.`,
    }
  }
  const name = projectName(fileName)
  const libraries = [...new Set(report.libraries.map(header => LIBRARY_BY_HEADER[header]).filter(Boolean))] as string[]
  return {
    ok: true, kind: 'ino', name, blockCount: report.translatedCount,
    warnings: report.warnings.map(warning => `Ligne ${warning.line} — ${warning.message}`),
    content: {
      name, blocks: report.blocks,
      activeFunctionId: report.blocks.find(block => block.key === 'function_def')?.id ?? null,
      ...(libraries.length ? { libraries } : {}),
    },
  }
}

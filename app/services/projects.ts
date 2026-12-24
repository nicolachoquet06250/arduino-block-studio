import { blockDefinitions } from '#shared/data/blocks'
import { normalizeWiring, type WiringDevice } from '~/services/wiringEditor'
import { normalizeArduinoLibraries, type ArduinoLibraryId } from '~/services/arduinoLibraries'
import type { Block, BlockKey, FieldValue } from '#shared/types/blocks'

export const PROJECTS_STORAGE_KEY = 'arduino-block-studio:projects:v1'
const FORMAT = 'arduino-block-studio'
const VERSION = 1
const MAX_FILE_SIZE = 2 * 1024 * 1024
const MAX_BLOCKS = 2000
const MAX_PROJECTS = 50

export interface StudioProject {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  blocks: Block[]
  activeFunctionId: string | null
  libraries?: ArduinoLibraryId[]
  wiring?: WiringDevice[]
}
export interface ProjectCollection {
  version: 1
  activeProjectId: string
  projects: StudioProject[]
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}
function identifier(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 128
}
function validateValue(value: unknown, depth = 0): value is FieldValue {
  if (depth > 16) return false
  if (typeof value === 'string') return value.length <= 65536
  if (typeof value === 'number') return Number.isFinite(value)
  if (Array.isArray(value)) return value.length <= 64 && value.every(item => typeof item === 'number' && Number.isFinite(item))
  if (!record(value)) return false
  if (value.kind === 'reference') return (value.symbol === 'variable' || value.symbol === 'constant') &&
    value.mode === 'use' && typeof value.name === 'string' && value.name.length <= 128
  if (value.kind === 'parameter') return identifier(value.functionId) && identifier(value.parameterId)
  if (value.kind === 'operation') return typeof value.operator === 'string' &&
    ['+', '-', '*', '/', '%'].includes(value.operator) &&
    validateValue(value.left, depth + 1) && validateValue(value.right, depth + 1)
  if (value.kind === 'function' || value.kind === 'builtin') {
    if (value.kind === 'function' ? !identifier(value.functionId) : !identifier(value.key)) return false
    return record(value.args) && Object.keys(value.args).length <= 64 &&
      Object.entries(value.args).every(([key, arg]) => key.length <= 128 && validateValue(arg, depth + 1))
  }
  return false
}
export function validateBlocks(value: unknown): value is Block[] {
  if (!Array.isArray(value)) return false
  const ids = new Set<string>()
  let count = 0
  const visit = (items: unknown[], parentId: string | null, depth: number): boolean => {
    if (depth > 32 || count + items.length > MAX_BLOCKS) return false
    for (const item of items) {
      if (!record(item) || !identifier(item.id) || ids.has(item.id) ||
        typeof item.key !== 'string' || !Object.hasOwn(blockDefinitions, item.key) ||
        (item.disabled !== undefined && typeof item.disabled !== 'boolean') ||
        item.parentId !== parentId || !record(item.fields) || !Array.isArray(item.children)) return false
      ids.add(item.id)
      count++
      if (Object.keys(item.fields).length > 64 || !Object.entries(item.fields).every(([name, field]) =>
        name.length <= 128 && validateValue(field))) return false
      if (item.children.length && blockDefinitions[item.key as BlockKey].type !== 'container') return false
      if (!visit(item.children, item.id, depth + 1)) return false
    }
    return true
  }
  return visit(value, null, 0)
}
function parseProject(value: unknown): StudioProject {
  if (!record(value) || !identifier(value.id) || typeof value.name !== 'string' ||
    !value.name.trim() || value.name.length > 80 || typeof value.createdAt !== 'number' ||
    !Number.isFinite(value.createdAt) || typeof value.updatedAt !== 'number' ||
    !Number.isFinite(value.updatedAt) || !validateBlocks(value.blocks) ||
    !(value.activeFunctionId === null || identifier(value.activeFunctionId))) {
    throw new Error('Projet invalide : structure ou données de blocs incorrectes.')
  }
  const active = value.activeFunctionId
  if (active && !value.blocks.some(block => block.id === active && block.key === 'function_def')) {
    throw new Error('Projet invalide : fonction active introuvable.')
  }
  return {
    id: value.id, name: value.name.trim(), createdAt: value.createdAt,
    updatedAt: value.updatedAt, blocks: JSON.parse(JSON.stringify(value.blocks)) as Block[],
    activeFunctionId: active as string | null,
    ...(value.libraries === undefined ? {} : { libraries: normalizeArduinoLibraries(value.libraries) }),
    ...(value.wiring === undefined ? {} : { wiring: normalizeWiring(value.wiring) }),
  }
}
export function parseProjectFile(raw: string): StudioProject {
  if (raw.length > MAX_FILE_SIZE) throw new Error('Fichier de projet trop volumineux (maximum 2 Mo).')
  let json: unknown
  try { json = JSON.parse(raw) } catch { throw new Error('Le fichier ne contient pas de JSON valide.') }
  if (!record(json) || json.app !== FORMAT || json.version !== VERSION) {
    throw new Error('Format ou version de projet ArduinoBlock Studio non pris en charge.')
  }
  return parseProject(json.project)
}
export function serializeProject(project: StudioProject): string {
  return JSON.stringify({ app: FORMAT, version: VERSION, project: parseProject(project) }, null, 2)
}
export function readProjectCollection(): ProjectCollection | null {
  const raw = localStorage.getItem(PROJECTS_STORAGE_KEY)
  if (!raw) return null
  const input: unknown = JSON.parse(raw)
  if (!record(input) || input.version !== VERSION || !Array.isArray(input.projects) ||
    input.projects.length < 1 || input.projects.length > MAX_PROJECTS ||
    !identifier(input.activeProjectId)) throw new Error('Bibliothèque de projets locale invalide.')
  const projects = input.projects.map(parseProject)
  if (new Set(projects.map(project => project.id)).size !== projects.length ||
    !projects.some(project => project.id === input.activeProjectId)) {
    throw new Error('Bibliothèque de projets incohérente.')
  }
  return { version: 1, activeProjectId: input.activeProjectId, projects }
}
export function writeProjectCollection(collection: ProjectCollection): void {
  localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(collection))
}
export function createProjectId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID() : `project-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}
export function canCreateProject(collection: ProjectCollection): boolean {
  return collection.projects.length < MAX_PROJECTS
}

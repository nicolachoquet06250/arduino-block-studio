// Client API projets cloud de l'éditeur (SPEC-79). Cookies de session
// httpOnly : aucun jeton manipulé côté navigateur. Erreurs typées pour
// distinguer invité (401), limite de plan (403 CLOUD_LIMIT) et hors-ligne.
import type { CloudProjectContent } from '#shared/saas/cloudProject'
import type { StudioProject } from '~/services/projects'

export interface CloudProjectRow {
  id: number
  name: string
  description?: string | null
  visibility?: string
  blocks?: unknown
  classId?: number | null
  classSessionId?: number | null
  className?: string | null
  createdAt?: string
  updatedAt?: string
}
export interface ClassSessionParticipation {
  id: number
  sessionId: number
  classId: number
  className: string
  teacherDisplayName?: string
  status: 'active' | 'inactive' | 'expired'
  expiresAt: string
  projectCount: number
  maxSessionProjects: number
}
export class CloudApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) { super(message) }
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      ...init,
    })
  } catch {
    throw new CloudApiError('Réseau indisponible.', 0, 'OFFLINE')
  }
  const data = await response.json().catch(() => ({})) as any
  if (!response.ok)
    throw new CloudApiError(data?.statusMessage ?? data?.message ?? 'Erreur cloud.', response.status, data?.data?.code)
  return data as T
}

export const cloudSession = () => api<any>('/api/auth/session')
export const listCloudProjects = () =>
  api<{ projects: CloudProjectRow[], personalProjectCount: number, plan: any, isOwner: boolean, maxCloudProjects: number | null, classSession: ClassSessionParticipation | null }>('/api/me/projects')
export const getCloudProject = (id: number) =>
  api<{ project: CloudProjectRow, content: CloudProjectContent }>(`/api/me/projects/${id}`)
export const createCloudProject = (name: string, content: CloudProjectContent) =>
  api<{ project: CloudProjectRow, scope?: 'classe' | 'personnel', classSession?: ClassSessionParticipation | null }>('/api/me/projects', { method: 'POST', body: JSON.stringify({ name, content }) })
export const saveCloudProject = (id: number, name: string, content: CloudProjectContent) =>
  api<{ project: CloudProjectRow }>(`/api/me/projects/${id}`, { method: 'PATCH', body: JSON.stringify({ name, content }) })
export const deleteCloudProject = (id: number) =>
  api<{ deleted: boolean }>(`/api/me/projects/${id}`, { method: 'DELETE' })
export const importCloudProjects = (projects: { name: string, content: CloudProjectContent }[]) =>
  api<{ imported: CloudProjectRow[], skippedCount: number, alreadyImportedCount: number, maxCloudProjects: number | null }>(
    '/api/me/projects/import', { method: 'POST', body: JSON.stringify({ projects }) })

export function toCloudContent(project: StudioProject): CloudProjectContent {
  return {
    name: project.name,
    blocks: JSON.parse(JSON.stringify(project.blocks)),
    activeFunctionId: project.activeFunctionId,
    ...(project.libraries ? { libraries: [...project.libraries] } : {}),
    ...(project.wiring ? { wiring: JSON.parse(JSON.stringify(project.wiring)) } : {}),
    localId: project.id,
    updatedAt: project.updatedAt,
  }
}

// Correspondance projet local <-> projet cloud, par compte, dans le
// navigateur. Elle évite les doublons à l'import et sait quel projet
// local autosauvegarder vers quel projet cloud.
const MAP_KEY = 'arduino-block-studio:cloud-map:v1'
const DISMISS_KEY = 'arduino-block-studio:cloud-import-dismissed:v1'
type CloudMap = Record<string, Record<string, number>>
function readJson<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? '') as T } catch { return fallback }
}
export function readCloudMap(userId: string | number): Record<string, number> {
  return readJson<CloudMap>(MAP_KEY, {})[String(userId)] ?? {}
}
export function writeCloudMap(userId: string | number, map: Record<string, number>): void {
  try {
    const all = readJson<CloudMap>(MAP_KEY, {})
    all[String(userId)] = map
    localStorage.setItem(MAP_KEY, JSON.stringify(all))
  } catch { /* correspondance reconstruisible via localId du contenu cloud */ }
}
export function importDismissed(userId: string | number): boolean {
  return readJson<Record<string, boolean>>(DISMISS_KEY, {})[String(userId)] === true
}
export function dismissImport(userId: string | number): void {
  try {
    const all = readJson<Record<string, boolean>>(DISMISS_KEY, {})
    all[String(userId)] = true
    localStorage.setItem(DISMISS_KEY, JSON.stringify(all))
  } catch { /* proposition réaffichée, sans perte */ }
}

/** Consultation enseignant (lecture seule) d'un projet de classe. */
export const getClassProjectForTeacher = (id: number) =>
  api<{ project: CloudProjectRow & { authorDisplayName: string, className: string }, content: CloudProjectContent, readOnly: true }>(`/api/me/class-projects/${id}`)

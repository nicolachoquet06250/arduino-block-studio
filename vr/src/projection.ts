import { blockDefinitions } from '#shared/data/blocks'
import type { Block, BlockKey, FieldDefinition, FieldValue } from '#shared/types/blocks'

export interface VrBlockEntry {
  id: string
  key: BlockKey
  title: string
  depth: number
  preview: string
  container: boolean
}

export function flattenBlocks(blocks: readonly Block[], depth = 0): VrBlockEntry[] {
  return blocks.flatMap((block) => {
    const definition = blockDefinitions[block.key]
    const fields = Object.entries(block.fields)
      .slice(0, 2)
      .map(([key, value]) => `${key}: ${fieldLabel(value)}`)
      .join(' · ')
    return [{
      id: block.id,
      key: block.key,
      title: definition.title,
      depth,
      preview: fields,
      container: definition.type === 'container',
    }, ...flattenBlocks(block.children, depth + 1)]
  })
}

export function fieldLabel(value: FieldValue | undefined): string {
  if (value === undefined) return '—'
  if (Array.isArray(value)) return `Grille ${value.length} cases`
  if (typeof value === 'object') {
    if (value.kind === 'reference') return value.name
    if (value.kind === 'operation') return 'expression'
    if (value.kind === 'builtin') return value.key
    if (value.kind === 'function') return 'appel de fonction'
    return 'paramètre'
  }
  return String(value).slice(0, 38)
}

export function editableFields(key: BlockKey): FieldDefinition[] {
  return (blockDefinitions[key].fields ?? []).filter(field =>
    field.type === 'number' || field.type === 'select')
}

export function cycleField(field: FieldDefinition, value: FieldValue | undefined, direction: -1 | 1): FieldValue | null {
  if (field.type === 'select' && field.options?.length) {
    const current = field.options.findIndex(option => String(option) === String(value ?? field.default))
    const index = (current + direction + field.options.length) % field.options.length
    return field.options[index] ?? null
  }
  if (field.type === 'number') {
    const number = Number(value ?? field.default ?? 0)
    const previous = Number.isFinite(number) ? number : 0
    const next = previous + direction
    return Math.min(field.max ?? Infinity, Math.max(field.min ?? -Infinity, next))
  }
  return null
}

export function paginateText(text: string, page: number, size = 12): { lines: string[]; pages: number; page: number } {
  const lines = text.split('\n')
  const perPage = Math.max(1, Math.floor(size))
  const pages = Math.max(1, Math.ceil(lines.length / perPage))
  const current = Math.max(0, Math.min(pages - 1, Math.trunc(page) || 0))
  return { lines: lines.slice(current * perPage, (current + 1) * perPage), pages, page: current }
}

export function wiringSummary(devices: readonly { label: string; pins: Record<string, string> }[]): string[] {
  return devices.map(device => `${device.label}: ${Object.entries(device.pins).map(([signal, pin]) => `${signal}→${pin}`).join(' · ')}`)
}

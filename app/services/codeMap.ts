import { generateArduinoCode } from '~/services/arduinoCode'
import type { ArduinoLibraryId } from '~/services/arduinoLibraries'
import type { Block } from '#shared/types/blocks'

export interface BlockCodeRange { blockId: string; startLine: number; endLine: number }
export interface BlockCodeMap { code: string; ranges: BlockCodeRange[] }

const marker = /^\s*\/\/ ABS-MAP-(BEGIN|END):(.+)$/

/**
 * setup/loop are emitted as C++ functions, not as statement markers.
 * Link their source IDs to the actual function delimiters.
 */
function addRootStructureRanges(blocks: Block[], result: BlockCodeMap): BlockCodeMap {
  const lines = result.code.split('\n')
  for (const key of ['setup', 'loop'] as const) {
    const start = lines.findIndex(line => line.trim() === `void ${key}() {`)
    if (start < 0) continue
    const end = lines.findIndex((line, index) => index > start && line === '}')
    if (end < 0) continue
    for (const block of blocks.filter(item => item.key === key && !item.disabled)) {
      result.ranges.push({ blockId: block.id, startLine: start + 1, endLine: end + 1 })
    }
  }
  return result
}

/**
 * Inspect the optional generator markers while removing every marker before
 * displaying or copying C++. The compiler never sees this instrumented source.
 */
export function generateBlockCodeMap(blocks: Block[], libraries: readonly ArduinoLibraryId[] = []): BlockCodeMap {
  const annotated = generateArduinoCode(blocks, true, libraries)
  const emitted: string[] = []
  const open = new Map<string, number>()
  const ranges: BlockCodeRange[] = []
  for (const line of annotated.split('\n')) {
    const match = marker.exec(line)
    if (match) {
      const kind = match[1]
      const id = match[2]!
      if (kind === 'BEGIN') open.set(id, emitted.length + 1)
      else {
        const start = open.get(id)
        if (start !== undefined && start <= emitted.length) {
          ranges.push({ blockId: id, startLine: start, endLine: emitted.length })
        }
        open.delete(id)
      }
    } else emitted.push(line)
  }
  const unmarked = emitted.join('\n')
  const source = generateArduinoCode(blocks, false, libraries)
  if (unmarked !== source) {
    // Invariant: the visible C++ is always exactly the canonical generated code.
    // Normalize gap offsets when removed marker lines affected blank compression.
    const originalLines = source.split('\n')
    const rawLines = unmarked.split('\n')
    const mapping: number[] = []
    let cursor = 0
    for (const line of rawLines) {
      while (cursor < originalLines.length && originalLines[cursor] !== line &&
        originalLines[cursor]?.trim() === '') cursor++
      if (originalLines[cursor] === line) {
        mapping.push(cursor + 1)
        cursor++
      } else mapping.push(Math.max(1, Math.min(originalLines.length, cursor + 1)))
    }
    return addRootStructureRanges(blocks, { code: source, ranges: ranges.map(r => ({
      blockId: r.blockId,
      startLine: mapping[r.startLine - 1] ?? r.startLine,
      endLine: mapping[r.endLine - 1] ?? r.endLine,
    })) })
  }
  return addRootStructureRanges(blocks, { code: source, ranges })
}

export function blockAtCodeLine(ranges: readonly BlockCodeRange[], line: number): string | null {
  const candidates = ranges.filter(r => r.startLine <= line && line <= r.endLine)
  candidates.sort((a,b) => (a.endLine - a.startLine) - (b.endLine - b.startLine))
  return candidates[0]?.blockId ?? null
}
export function codeRangeForBlock(ranges: readonly BlockCodeRange[], id: string): BlockCodeRange | null {
  return ranges.find(r => r.blockId === id) ?? null
}

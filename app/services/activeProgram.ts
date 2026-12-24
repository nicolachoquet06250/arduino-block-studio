import type { Block } from '#shared/types/blocks'

// Keep declarations available to their callers when a statement is paused.
export function canToggleBlock(block: Block): boolean {
  return block.key !== 'function_def' && block.key !== 'param' &&
    !((block.key === 'variable' || block.key === 'constant') && block.fields.mode === 'init')
}

// Compilation, pin diagnostics and simulation run the same tree. A disabled
// condition also owns the following branches, even though they are siblings.
export function activeProgram(blocks: Block[]): Block[] {
  const result: Block[] = []
  let skipBranches = false
  for (const block of blocks) {
    if (block.key !== 'else_if' && block.key !== 'else') skipBranches = false
    if (skipBranches) continue
    if (block.disabled && canToggleBlock(block)) {
      skipBranches = block.key === 'if'
      continue
    }
    result.push(block.children.length ? { ...block, children: activeProgram(block.children) } : block)
  }
  return result
}

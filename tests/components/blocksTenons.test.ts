import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const workspace = readFileSync('app/components/WorkspaceBlock.vue', 'utf8')
const simulator = readFileSync('app/components/ArduinoSimulator.vue', 'utf8')
const colors = readFileSync('app/assets/css/blockColors.module.css', 'utf8')

describe('blocs puzzle et simulateur', () => {
  it('COMP-BLOC2-01 tenons marques', () => {
    expect(workspace).toContain('--tab: 10px')
    expect(workspace).toContain('width: 40px')
    expect(workspace).toContain('height: var(--tab)')
    expect(workspace).toContain('polygon(0 0, 100% 0, 85% 100%, 15% 100%)')
  })
  it('COMP-BLOC2-02 encoches marquees', () => {
    expect(workspace).toContain('--outer-notch: 26px')
    expect(workspace).toContain('calc(var(--notch) + 6px) var(--tab)')
    expect(workspace).toContain('calc(var(--notch) + 34px) var(--tab)')
    expect(workspace).toContain('calc(var(--indent) + var(--notch))')
    expect(workspace).toContain('border-top-left-radius: 42px 14px; clip-path: none')
  })
  it('COMP-BLOC2-03 simulateur tokens theme', () => {
    expect(simulator).toContain('var(--abs-surface)')
    expect(simulator).not.toContain('#111c2a')
  })
  it('COMP-BLOC2-04 logique bleu maquette', () => {
    expect(colors).toContain('.logic { --block-color: #2563eb; }')
    expect(workspace).toContain('background: var(--block-color)')
  })
})

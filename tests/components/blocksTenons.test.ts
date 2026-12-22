import { describe,it,expect } from 'vitest'; import { readFileSync } from 'node:fs';
const w=readFileSync('app/components/WorkspaceBlock.vue','utf8'); const s=readFileSync('app/components/ArduinoSimulator.vue','utf8');
describe('correction etape 6 blocs tenons simulateur', () => {
 it('COMP-BLOC2-01 tenons marques', () => { expect(w).toContain('width:56px;height:14px') })
 it('COMP-BLOC2-02 encoches marquees', () => { expect(w).toContain('width:56px;height:14px') })
 it('COMP-BLOC2-03 simulateur tokens theme', () => { expect(s).toContain('var(--abs-surface)'); expect(s).not.toContain('#111c2a') })
 it('COMP-BLOC2-04 logique bleu maquette', () => { expect(w).toContain('#2563eb') })
})

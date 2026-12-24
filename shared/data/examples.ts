import type { Block, BlockFields, BlockKey, ExampleKey } from '#shared/types/blocks'

// Fixtures are recreated on each load so editing a sample never mutates its template.
function node(id: string, key: BlockKey, fields: BlockFields = {}, children: Block[] = [], parentId: string | null = null): Block {
  return { id, key, fields, parentId, children: children.map(child => ({ ...child, parentId: id })) }
}
const setup = (children: Block[]) => node('s1', 'setup', {}, children)
const loop = (children: Block[]) => node('l1', 'loop', {}, children)

export function createExample(name: ExampleKey): Block[] {
  switch (name) {
    case 'blink':
      return [setup([node('p1', 'pin_mode', { pin: 13, mode: 'OUTPUT' })]), loop([
        node('d1', 'digital_write', { pin: 13, state: 'HIGH' }), node('t1', 'delay', { ms: 1000 }),
        node('d2', 'digital_write', { pin: 13, state: 'LOW' }), node('t2', 'delay', { ms: 1000 }),
      ])]
    case 'potentiometer':
      return [setup([node('p1', 'pin_mode', { pin: 9, mode: 'OUTPUT' }), node('b1', 'serial_begin', { baud: 9600 })]), loop([
        node('a1', 'analog_write', { pin: 9, val: 180 }), node('sp1', 'serial_print', { msg: 'Valeur Potentiometre A0: {A0}' }), node('t1', 'delay', { ms: 500 }),
      ])]
    case 'buzzer':
      return [setup([node('p1', 'pin_mode', { pin: 6, mode: 'OUTPUT' })]), loop([
        node('sv1', 'servo_write', { pin: 6, angle: 45 }), node('t1', 'delay', { ms: 800 }),
        node('sv2', 'servo_write', { pin: 6, angle: 135 }), node('t2', 'delay', { ms: 800 }),
      ])]
    case 'matrix':
      return [setup([node('m0', 'matrix_draw', { pattern: 'Vide', brightness: 8 })]), loop([
        node('m1', 'matrix_draw', { pattern: 'Coeur', brightness: 10 }), node('t1', 'delay', { ms: 800 }),
        node('m2', 'matrix_draw', { pattern: 'Sourire', brightness: 10 }), node('t2', 'delay', { ms: 800 }),
        node('m3', 'matrix_draw', { pattern: 'Flèche', brightness: 10 }), node('t3', 'delay', { ms: 800 }),
      ])]
    case 'lcd_hello_world':
      return [setup([
        node('lcd-init', 'lcd_i2c', { mode: 'begin', address: 39, columns: 16 }),
        node('lcd-cursor', 'lcd_i2c', { mode: 'cursor', column: 0, row: 0 }),
        node('lcd-hello', 'lcd_i2c', { mode: 'print', message: 'Hello World' }),
      ]), loop([])]
    case 'serial':
      return [setup([node('b1', 'serial_begin', { baud: 9600 }), node('sp1', 'serial_print', { msg: '--- System Ready ---' })]), loop([
        node('sp2', 'serial_print', { msg: 'Capteur A0 mesure : {A0}' }), node('t1', 'delay', { ms: 1000 }),
      ])]
  }
}

export const exampleMenu: { key: ExampleKey; title: string; icon: string; color: string }[] = [
  { key: 'blink', title: 'Blink (LED Clignotante)', icon: 'bolt', color: 'iconBlink' },
  { key: 'potentiometer', title: 'Gradateur Potentiomètre', icon: 'sliders', color: 'iconPotentiometer' },
  { key: 'matrix', title: 'Animation Matrice LED 8x8', icon: 'border-all', color: 'iconMatrix' },
  { key: 'buzzer', title: 'Servomoteur & Position', icon: 'music', color: 'iconServo' },
  { key: 'serial', title: 'Moniteur Série & Compteur', icon: 'terminal', color: 'iconSerial' },
  { key: 'lcd_hello_world', title: 'Hello World (Écran LCD)', icon: 'display', color: 'iconMatrix' },
]

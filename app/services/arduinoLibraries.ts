import type { Block } from '#shared/types/blocks'

export const arduinoLibraries = [
  { id: 'wire', name: 'Wire', header: 'Wire.h', category: 'Communication', description: 'Bus I²C pour capteurs et écrans compatibles.' },
  { id: 'servo', name: 'Servo', header: 'Servo.h', category: 'Actionneurs', description: 'Pilotage de servomoteurs avec la bibliothèque Arduino fournie.' },
  { id: 'ledcontrol', name: 'LedControl', header: 'LedControl.h', category: 'Affichage', description: 'Matrices et modules LED MAX7219 pilotés par LedControl.' },
  { id: 'math', name: 'Math', header: 'math.h', category: 'Calcul', description: 'Fonctions mathématiques disponibles dans la chaîne AVR.' },
] as const

export type ArduinoLibraryId = typeof arduinoLibraries[number]['id']
export const arduinoLibraryIds: ArduinoLibraryId[] = arduinoLibraries.map(lib => lib.id)
const set = new Set<string>(arduinoLibraryIds)

export function isArduinoLibraryId(value: unknown): value is ArduinoLibraryId {
  return typeof value === 'string' && set.has(value)
}
export function normalizeArduinoLibraries(value: unknown): ArduinoLibraryId[] {
  if (!Array.isArray(value) || value.length > arduinoLibraryIds.length || !value.every(isArduinoLibraryId) ||
    new Set(value).size !== value.length) throw new Error('Bibliothèques du projet invalides ou indisponibles dans le compilateur.')
  return [...value]
}
export function libraryHeaders(ids: readonly ArduinoLibraryId[]): string[] {
  return arduinoLibraries.filter(lib => ids.includes(lib.id)).map(lib => '#include <' + lib.header + '>')
}
export function libraryRequirements(blocks: readonly Block[]): ArduinoLibraryId[] {
  const used = new Set<ArduinoLibraryId>()
  const visit = (nodes: readonly Block[]) => {
    for (const block of nodes) {
      switch (block.key) {
        case 'servo_write': used.add('servo'); break
        case 'matrix_draw':
        case 'matrix_custom': used.add('ledcontrol'); break
        case 'i2c_bus':
        case 'lcd_i2c':
        case 'lcd_value':
        case 'lcd_format':
        case 'lcd_glyph':
        case 'lcd_progress':
        case 'lcd_menu':
        case 'lcd_page':
        case 'lcd_scroll':
        case 'lcd_cursor':
        case 'lcd_region':
        case 'lcd_indicator': used.add('wire'); break
        case 'math_function': used.add('math'); break
      }
      visit(block.children)
    }
  }
  visit(blocks)
  return arduinoLibraryIds.filter(id => used.has(id))
}

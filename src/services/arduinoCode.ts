import { matrixPatterns, normalizeGrid } from '@/data/matrixPatterns'
import type { Block } from '@/types/blocks'

export function sanitizeIdentifier(value: string): string {
  const clean = (value || 'MonMotif').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_]/g, '_')
  return /^[A-Za-z_]/.test(clean) ? clean : `image_${clean}`
}
function pin(value: unknown): number { return Math.max(0, Math.min(99, Number(value) || 0)) }
function integer(value: unknown, min: number, max: number): number {
  const v = Number(value)
  return Number.isFinite(v) ? Math.max(min, Math.min(max, Math.trunc(v))) : min
}
function asRows(pattern: number[]): string[] {
  const grid = normalizeGrid(pattern)
  return Array.from({ length: 8 }, (_, row) => `  B${grid.slice(row * 8, row * 8 + 8).join('')}`)
}
function escapeCppString(value: unknown): string {
  return String(value ?? '').replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('\r', '\\r').replaceAll('\n', '\\n')
}
function serialExpression(value: unknown): string {
  const message = String(value ?? '')
  if (!message.includes('{A0}')) return `"${escapeCppString(message)}"`
  const fragments = message.split('{A0}')
  return fragments.map((frag, index) => `${index ? ' + String(analogRead(A0)) + ' : ''}String("${escapeCppString(frag)}")`).join('')
}
function flatten(blocks: Block[]): Block[] { return blocks.flatMap(block => [block, ...flatten(block.children)]) }

/** Converts the Vue block tree into an Arduino sketch, including required dependencies and globals. */
export function generateArduinoCode(blocks: Block[]): string {
  const all = flatten(blocks)
  const servos = [...new Set(all.filter(b => b.key === 'servo_write').map(b => pin(b.fields.pin)))].sort((a,b) => a-b)
  const hasMatrix = all.some(b => b.key === 'matrix_draw' || b.key === 'matrix_custom')
  const matrixHelpers: string[] = []
  const helperNames = new Map<string, string>()
  let helperIndex = 0

  for (const block of all) {
    if (block.key !== 'matrix_draw' && block.key !== 'matrix_custom') continue
    const name = block.key === 'matrix_draw' ? String(block.fields.pattern ?? 'Vide') : String(block.fields.name ?? 'MonMotif')
    const grid = block.key === 'matrix_draw' ? (matrixPatterns[name] ?? matrixPatterns.Vide!) : normalizeGrid(block.fields.grid)
    // Every occurrence gets its own global constant, even if names are repeated.
    const identifier = `matrix_${sanitizeIdentifier(name)}_${++helperIndex}`
    helperNames.set(block.id, identifier)
    matrixHelpers.push(`const byte ${identifier}[8] = {\n${asRows(grid).join(',\n')}\n};`)
  }

  function statement(block: Block, depth: number): string[] {
    const pad = '  '.repeat(depth)
    const f = block.fields
    switch (block.key) {
      case 'pin_mode': return [`${pad}pinMode(${pin(f.pin)}, ${f.mode === 'INPUT' ? 'INPUT' : 'OUTPUT'});`]
      case 'digital_write': return [`${pad}digitalWrite(${pin(f.pin)}, ${f.state === 'HIGH' ? 'HIGH' : 'LOW'});`]
      case 'analog_write': return [`${pad}analogWrite(${pin(f.pin)}, ${integer(f.val, 0, 255)});`]
      case 'delay': return [`${pad}delay(${integer(f.ms, 0, 60000)});`]
      case 'serial_begin': return [`${pad}Serial.begin(${integer(f.baud, 300, 2000000)});`]
      case 'serial_print': return [`${pad}Serial.println(${serialExpression(f.msg)});`]
      case 'servo_write': return [`${pad}servoPin${pin(f.pin)}.write(${integer(f.angle, 0, 180)});`]
      case 'matrix_draw':
      case 'matrix_custom': {
        const identifier = helperNames.get(block.id)
        if (!identifier) return []
        const brightness = block.key === 'matrix_draw' ? integer(f.brightness, 1, 15) : 8
        return [
          `${pad}lc.setIntensity(0, ${brightness});`,
          `${pad}for (int row = 0; row < 8; ++row) {`,
          `${pad}  lc.setRow(0, row, ${identifier}[row]);`,
          `${pad}}`,
        ]
      }
      case 'setup':
      case 'loop': return block.children.flatMap(child => statement(child, depth))
    }
    return []
  }

  const explicitSetup = blocks.filter(b => b.key === 'setup')
  const explicitLoop = blocks.filter(b => b.key === 'loop')
  const implicit = blocks.filter(b => b.key !== 'setup' && b.key !== 'loop')
  const setupStatements = explicitSetup.flatMap(b => statement(b, 1))
  const loopStatements = [...explicitLoop, ...implicit].flatMap(b => statement(b, 1))
  const headers = ['// Code C++ généré par ArduinoBlock Studio', '#include <Arduino.h>']
  if (servos.length) headers.push('#include <Servo.h>')
  if (hasMatrix) headers.push('#include <LedControl.h>')
  const globals: string[] = []
  for (const servoPin of servos) globals.push(`Servo servoPin${servoPin};`)
  if (hasMatrix) globals.push('LedControl lc = LedControl(12, 11, 10, 1); // DIN, CLK, CS, devices')
  globals.push(...matrixHelpers)
  const preSetup = [
    ...(hasMatrix ? ['  lc.shutdown(0, false);', '  lc.setIntensity(0, 8);', '  lc.clearDisplay(0);'] : []),
    ...servos.map(servoPin => `  servoPin${servoPin}.attach(${servoPin});`),
  ]
  return [
    headers.join('\n'),
    globals.length ? globals.join('\n\n') : '',
    'void setup() {',
    ...(preSetup.length || setupStatements.length ? [...preSetup, ...setupStatements] : ['  // Vos configurations ici']),
    '}',
    '',
    'void loop() {',
    ...(loopStatements.length ? loopStatements : ['  // Votre code principal ici']),
    '}',
  ].join('\n').replace(/\n{3,}/g, '\n\n') + '\n'
}

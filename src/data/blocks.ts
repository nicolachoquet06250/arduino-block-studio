import { parameterTypes } from '@/types/blocks'
import type { BlockDefinition, BlockKey, Category } from '@/types/blocks'

export const blockDefinitions: Record<BlockKey, BlockDefinition> = {
  random_number: { category: 'operations', title: 'Nombre aléatoire', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ['maximum', 'interval'] },
    { name: 'min', type: 'number', default: 0 },
    { name: 'max', type: 'number', default: 100 },
  ] },
  math_function: { category: 'operations', title: 'Fonctions mathématiques', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ['abs', 'min', 'max', 'sqrt', 'pow', 'round'] },
    { name: 'value', type: 'number', default: 4 },
    { name: 'other', type: 'number', default: 2 },
  ] },
  constrain_value: { category: 'operations', title: 'Limiter une valeur', color: 'operation', fields: [
    { name: 'value', type: 'number', default: 90 },
    { name: 'min', type: 'number', default: 0 },
    { name: 'max', type: 'number', default: 180 },
  ] },
  array: { category: 'structure', title: 'Tableau', color: 'variable', fields: [
    { name: 'mode', type: 'select', options: ['declare', 'read', 'write'] },
    { name: 'name', type: 'text', default: 'valeurs' },
    { name: 'dataType', type: 'select', options: ['int', 'long', 'float', 'byte'], default: 'int' },
    { name: 'size', type: 'number', default: 8, min: 1, max: 64 },
    { name: 'index', type: 'number', default: 0, min: 0 },
    { name: 'value', type: 'number', default: 0 },
  ] },
  time_micros: { category: 'control', title: 'Chronomètre (micros)', color: 'delay', fields: [
    { name: 'mode', type: 'select', options: ['now', 'elapsed'] },
    { name: 'from', type: 'number', default: 0, unit: 'µs' },
  ] },
  pulse_in: { category: 'io', title: 'Mesurer une impulsion', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] },
    { name: 'level', type: 'select', options: ['HIGH', 'LOW'] },
    { name: 'timeout', type: 'number', default: 1000000, min: 1, unit: 'µs' },
  ] },
  serial_available: { category: 'serial', title: 'Octets série disponibles', color: 'serial' },
  button_debounce: { category: 'io', title: 'Bouton anti-rebond', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] },
    { name: 'mode', type: 'select', options: ['pressed', 'just_pressed', 'just_released'] },
    { name: 'active', type: 'select', options: ['HIGH', 'LOW'] },
    { name: 'debounce', type: 'number', default: 40, min: 1, max: 1000, unit: 'ms' },
  ] },
  eeprom: { category: 'control', title: 'Mémoire EEPROM', color: 'delay', fields: [
    { name: 'mode', type: 'select', options: ['read', 'write', 'update'] },
    { name: 'address', type: 'number', default: 0, min: 0, max: 1023 },
    { name: 'value', type: 'number', default: 0, min: 0, max: 255 },
  ] },
  i2c: { category: 'io', title: 'Communication I²C', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ['init', 'write', 'request', 'read'] },
    { name: 'address', type: 'number', default: 72, min: 0, max: 127 },
    { name: 'value', type: 'number', default: 10, min: 0, max: 255 },
    { name: 'quantity', type: 'number', default: 1, min: 1, max: 32 },
  ] },
  setup: { category: 'structure', title: 'Initialisation (Setup)', color: 'setup', type: 'container' },
  loop: { category: 'structure', title: 'Boucle Infinie (Loop)', color: 'loop', type: 'container' },
  if: { category: 'structure', title: 'Si (if)', color: 'logic', type: 'container', fields: [
    { name: 'left', type: 'number', default: 0 },
    { name: 'operator', type: 'select', options: ['==', '!=', '>', '>=', '<', '<='] },
    { name: 'right', type: 'number', default: 1 },
  ] },
  else_if: { category: 'structure', title: 'Sinon Si (else if)', color: 'logic', type: 'container', fields: [
    { name: 'left', type: 'number', default: 0 },
    { name: 'operator', type: 'select', options: ['==', '!=', '>', '>=', '<', '<='] },
    { name: 'right', type: 'number', default: 1 },
  ] },
  else: { category: 'structure', title: 'Sinon (else)', color: 'logic', type: 'container' },
  variable: { category: 'structure', title: 'Variable', color: 'variable', fields: [
    { name: 'mode', type: 'select', options: ['init', 'use', 'assign'] },
    { name: 'name', type: 'text', default: 'compteur' },
    { name: 'dataType', type: 'select', options: parameterTypes, default: 'int' },
    { name: 'value', type: 'number', default: 0 },
  ] },
  constant: { category: 'structure', title: 'Constante', color: 'constant', fields: [
    { name: 'mode', type: 'select', options: ['init', 'use'] },
    { name: 'name', type: 'text', default: 'limite' },
    { name: 'dataType', type: 'select', options: parameterTypes, default: 'int' },
    { name: 'value', type: 'number', default: 10 },
  ] },
  op_add: { category: 'operations', title: 'Addition (+)', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 }, { name: 'right', type: 'number', default: 0 },
  ] },
  op_subtract: { category: 'operations', title: 'Soustraction (−)', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 }, { name: 'right', type: 'number', default: 0 },
  ] },
  op_multiply: { category: 'operations', title: 'Multiplication (×)', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 }, { name: 'right', type: 'number', default: 0 },
  ] },
  op_divide: { category: 'operations', title: 'Division (÷)', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 }, { name: 'right', type: 'number', default: 1 },
  ] },
  op_modulo: { category: 'operations', title: 'Modulo (%)', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 }, { name: 'right', type: 'number', default: 1 },
  ] },
  function_def: { category: 'structure', title: 'Définition de fonction', color: 'setup', type: 'container', fields: [
    { name: 'name', type: 'text', default: 'maFonction' },
    { name: 'returnType', type: 'select', options: parameterTypes, default: 'float' },
  ] },
  function_call: { category: 'structure', title: 'Fonction', color: 'logic', fields: [
    { name: 'functionId', type: 'text', default: '' },
  ] },
  function_return: { category: 'structure', title: 'Return', color: 'logic', fields: [
    { name: 'value', type: 'number', default: 0 },
  ] },
  param: { category: 'structure', title: 'Param', color: 'variable', fields: [
    { name: 'name', type: 'text', default: 'parametre' },
    { name: 'dataType', type: 'select', options: parameterTypes, default: 'int' },
  ] },
  analog_read: { category: 'io', title: 'Lire entrée analogique', color: 'io', fields: [
    { name: 'pin', type: 'select', options: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'] },
  ] },
  digital_read: { category: 'io', title: 'Lire entrée numérique', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] },
    { name: 'mode', type: 'select', options: ['normal', 'inverse'] },
  ] },
  for_loop: { category: 'structure', title: 'Boucle Pour (for)', color: 'loop', type: 'container', fields: [
    { name: 'start', type: 'number', default: 0 },
    { name: 'end', type: 'number', default: 10 },
    { name: 'step', type: 'number', default: 1 },
    { name: 'mode', type: 'select', options: ['croissant', 'decroissant', 'personnalise'] },
  ] },
  while_loop: { category: 'structure', title: 'Boucle Tant que', color: 'logic', type: 'container', fields: [
    { name: 'mode', type: 'select', options: ['while', 'do_while'] },
    { name: 'condition', type: 'number', default: 1 },
  ] },
  op_compare: { category: 'operations', title: 'Comparaison', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 },
    { name: 'operator', type: 'select', options: ['==', '!=', '>', '>=', '<', '<='] },
    { name: 'right', type: 'number', default: 1 },
  ] },
  op_logic: { category: 'operations', title: 'Logique ET/OU/NON', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ['and', 'or', 'not'] },
    { name: 'left', type: 'number', default: 0 },
    { name: 'right', type: 'number', default: 0 },
  ] },
  op_map: { category: 'operations', title: 'Convertir plage (Map)', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ['long', 'float', 'double'] },
    { name: 'value', type: 'number', default: 512 },
    { name: 'inMin', type: 'number', default: 0 },
    { name: 'inMax', type: 'number', default: 1023 },
    { name: 'outMin', type: 'number', default: 0 },
    { name: 'outMax', type: 'number', default: 255 },
  ] },
  time_millis: { category: 'control', title: 'Chronomètre (millis)', color: 'delay', fields: [
    { name: 'mode', type: 'select', options: ['now', 'elapsed'] },
    { name: 'from', type: 'number', default: 0, unit: 'ms' },
  ] },
  serial_read: { category: 'serial', title: 'Lire port série', color: 'serial', fields: [
    { name: 'mode', type: 'select', options: ['available', 'read'] },
  ] },
  buzzer: { category: 'io', title: 'Buzzer (tone)', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [8, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13] },
    { name: 'mode', type: 'select', options: ['timed', 'continuous', 'stop'] },
    { name: 'frequency', type: 'number', default: 440, min: 1, unit: 'Hz' },
    { name: 'duration', type: 'number', default: 500, min: 0, unit: 'ms' },
  ] },
  pin_mode: { category: 'io', title: 'Configurer Broche', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [13, 9, 6, 3, 2] }, { name: 'mode', type: 'select', options: ['OUTPUT', 'INPUT', 'INPUT_PULLUP'] },
  ] },
  digital_write: { category: 'io', title: 'Ecrire Broche Numérique', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [13, 9, 2] }, { name: 'state', type: 'select', options: ['HIGH', 'LOW'] },
  ] },
  analog_write: { category: 'io', title: 'Ecrire PWM / Gradation', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [9, 6, 5, 3] }, { name: 'val', type: 'number', default: 128, min: 0, max: 255 },
  ] },
  delay: { category: 'control', title: 'Attendre (Pause)', color: 'delay', fields: [
    { name: 'ms', type: 'number', default: 1000, min: 0, unit: 'ms' },
  ] },
  serial_begin: { category: 'serial', title: 'Initialiser Moniteur Série', color: 'serial', fields: [
    { name: 'baud', type: 'select', options: [9600, 115200], unit: 'bauds' },
  ] },
  serial_print: { category: 'serial', title: 'Afficher sur Moniteur Série', color: 'serial', fields: [
    { name: 'msg', type: 'text', default: 'Bonjour Arduino!' },
  ] },
  servo_write: { category: 'io', title: 'Pivoter Servomoteur', color: 'servo', fields: [
    { name: 'pin', type: 'select', options: [6, 9] }, { name: 'angle', type: 'number', default: 90, min: 0, max: 180, unit: '°' },
  ] },
  matrix_draw: { category: 'display', title: 'Matrice LED 8x8', color: 'matrix', fields: [
    { name: 'pattern', type: 'select', options: ['Coeur', 'Sourire', 'Triste', 'Croix', 'Flèche', 'Plein', 'Vide'] },
    { name: 'brightness', type: 'number', default: 8, min: 1, max: 15 },
  ] },
  matrix_custom: { category: 'display', title: 'Matrice LED 8x8 Custom', color: 'matrix', fields: [
    { name: 'name', type: 'text', default: 'MonMotif' }, { name: 'grid', type: 'matrix_grid', default: Array(64).fill(0) },
  ] },
}

export const categories: { key: Category; label: string; icon: string; color: string }[] = [
  { key: 'all', label: 'Tous', icon: 'layer-group', color: 'iconAll' },
  { key: 'structure', label: 'Structure', icon: 'sitemap', color: 'iconStructure' },
  { key: 'io', label: 'Broches E/S', icon: 'plug', color: 'iconIo' },
  { key: 'display', label: 'Matrice', icon: 'border-all', color: 'iconMatrix' },
  { key: 'control', label: 'Contrôle', icon: 'arrows-spin', color: 'iconControl' },
  { key: 'operations', label: 'Opérations', icon: 'calculator', color: 'iconOperations' },
  { key: 'serial', label: 'Moniteur', icon: 'desktop', color: 'iconSerial' },
]

export const childActionKeys: BlockKey[] = ['function_call', 'function_return', 'param', 'if', 'else_if', 'else', 'variable', 'constant', 'pin_mode', 'digital_write', 'analog_write', 'matrix_draw', 'delay', 'serial_begin', 'serial_print', 'servo_write', 'analog_read', 'digital_read', 'for_loop', 'while_loop', 'op_compare', 'op_logic', 'op_map', 'time_millis', 'serial_read', 'buzzer', 'random_number', 'math_function', 'constrain_value', 'array', 'time_micros', 'pulse_in', 'serial_available', 'button_debounce', 'eeprom', 'i2c']

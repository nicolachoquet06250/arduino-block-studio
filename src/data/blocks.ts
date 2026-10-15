import { parameterTypes } from '@/types/blocks'
import type { BlockDefinition, BlockKey, Category } from '@/types/blocks'

export const blockDefinitions: Record<BlockKey, BlockDefinition> = {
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
  pin_mode: { category: 'io', title: 'Configurer Broche', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [13, 9, 6, 3, 2] }, { name: 'mode', type: 'select', options: ['OUTPUT', 'INPUT'] },
  ] },
  digital_write: { category: 'io', title: 'Ecrire Broche Numérique', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [13, 9, 2] }, { name: 'state', type: 'select', options: ['HIGH', 'LOW'] },
  ] },
  analog_write: { category: 'io', title: 'Ecrire PWM / Gradation', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [9, 6, 5, 3] }, { name: 'val', type: 'number', default: 128, min: 0, max: 255 },
  ] },
  delay: { category: 'control', title: 'Attendre (Pause)', color: 'delay', fields: [
    { name: 'ms', type: 'number', default: 1000, min: 0 },
  ] },
  serial_begin: { category: 'serial', title: 'Initialiser Moniteur Série', color: 'serial', fields: [
    { name: 'baud', type: 'select', options: [9600, 115200] },
  ] },
  serial_print: { category: 'serial', title: 'Afficher sur Moniteur Série', color: 'serial', fields: [
    { name: 'msg', type: 'text', default: 'Bonjour Arduino!' },
  ] },
  servo_write: { category: 'io', title: 'Pivoter Servomoteur', color: 'servo', fields: [
    { name: 'pin', type: 'select', options: [6, 9] }, { name: 'angle', type: 'number', default: 90, min: 0, max: 180 },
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

export const childActionKeys: BlockKey[] = ['function_call', 'function_return', 'param', 'if', 'else_if', 'else', 'variable', 'constant', 'pin_mode', 'digital_write', 'analog_write', 'matrix_draw', 'delay', 'serial_begin', 'serial_print', 'servo_write']

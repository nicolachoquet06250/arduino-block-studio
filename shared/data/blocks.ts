import { parameterTypes } from '#shared/types/blocks'
import type { BlockCategory, BlockDefinition, BlockKey, CategoryFamily } from '#shared/types/blocks'

export const blockDefinitions: Record<BlockKey, BlockDefinition> = {
  setup: { category: 'program', title: 'Initialisation (Setup)', color: 'setup', type: 'container' },
  loop: { category: 'program', title: 'Boucle Infinie (Loop)', color: 'loop', type: 'container' },
  if: { category: 'conditions', title: 'Si (if)', color: 'logic', type: 'container', fields: [
    { name: 'left', type: 'number', default: 0 },
    { name: 'operator', type: 'select', options: ['==', '!=', '>', '>=', '<', '<='] },
    { name: 'right', type: 'number', default: 1 },
  ] },
  else_if: { category: 'conditions', title: 'Sinon Si (else if)', color: 'logic', type: 'container', fields: [
    { name: 'left', type: 'number', default: 0 },
    { name: 'operator', type: 'select', options: ['==', '!=', '>', '>=', '<', '<='] },
    { name: 'right', type: 'number', default: 1 },
  ] },
  else: { category: 'conditions', title: 'Sinon (else)', color: 'logic', type: 'container' },
  variable: { category: 'variables', title: 'Variable', color: 'variable', fields: [
    { name: 'mode', type: 'select', options: ['init', 'use', 'assign'] },
    { name: 'name', type: 'text', default: 'compteur' },
    { name: 'dataType', type: 'select', options: parameterTypes, default: 'int' },
    { name: 'value', type: 'number', default: 0 },
  ] },
  constant: { category: 'variables', title: 'Constante', color: 'constant', fields: [
    { name: 'mode', type: 'select', options: ['init', 'use'] },
    { name: 'name', type: 'text', default: 'limite' },
    { name: 'dataType', type: 'select', options: parameterTypes, default: 'int' },
    { name: 'value', type: 'number', default: 10 },
  ] },
  op_add: { category: 'math', title: 'Addition (+)', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 }, { name: 'right', type: 'number', default: 0 },
  ] },
  op_subtract: { category: 'math', title: 'Soustraction (−)', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 }, { name: 'right', type: 'number', default: 0 },
  ] },
  op_multiply: { category: 'math', title: 'Multiplication (×)', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 }, { name: 'right', type: 'number', default: 0 },
  ] },
  op_divide: { category: 'math', title: 'Division (÷)', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 }, { name: 'right', type: 'number', default: 1 },
  ] },
  op_modulo: { category: 'math', title: 'Modulo (%)', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 }, { name: 'right', type: 'number', default: 1 },
  ] },
  function_def: { category: 'functions', title: 'Définition de fonction', color: 'setup', type: 'container', fields: [
    { name: 'name', type: 'text', default: 'maFonction' },
    { name: 'returnType', type: 'select', options: parameterTypes, default: 'float' },
  ] },
  function_call: { category: 'functions', title: 'Fonction', color: 'logic', fields: [
    { name: 'functionId', type: 'text', default: '' },
  ] },
  function_return: { category: 'functions', title: 'Return', color: 'logic', fields: [
    { name: 'value', type: 'number', default: 0 },
  ] },
  param: { category: 'functions', title: 'Param', color: 'variable', fields: [
    { name: 'name', type: 'text', default: 'parametre' },
    { name: 'dataType', type: 'select', options: parameterTypes, default: 'int' },
  ] },
  analog_read: { category: 'pins', title: 'Lire entrée analogique', color: 'io', fields: [
    { name: 'pin', type: 'select', options: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'] },
  ] },
  digital_read: { category: 'pins', title: 'Lire entrée numérique', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] },
    { name: 'mode', type: 'select', options: ['normal', 'inverse'] },
  ] },
  for_loop: { category: 'loops', title: 'Boucle Pour (for)', color: 'loop', type: 'container', fields: [
    { name: 'start', type: 'number', default: 0 },
    { name: 'end', type: 'number', default: 10 },
    { name: 'step', type: 'number', default: 1 },
    { name: 'mode', type: 'select', options: ['croissant', 'decroissant', 'personnalise'] },
  ] },
  while_loop: { category: 'loops', title: 'Boucle Tant que', color: 'logic', type: 'container', fields: [
    { name: 'mode', type: 'select', options: ['while', 'do_while'] },
    { name: 'condition', type: 'number', default: 1 },
  ] },
  op_compare: { category: 'logic', title: 'Comparaison', color: 'operation', fields: [
    { name: 'left', type: 'number', default: 0 },
    { name: 'operator', type: 'select', options: ['==', '!=', '>', '>=', '<', '<='] },
    { name: 'right', type: 'number', default: 1 },
  ] },
  op_logic: { category: 'logic', title: 'Logique ET/OU/NON', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ['and', 'or', 'not'] },
    { name: 'left', type: 'number', default: 0 },
    { name: 'right', type: 'number', default: 0 },
  ] },
  op_map: { category: 'math', title: 'Convertir plage (Map)', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ['long', 'float', 'double'] },
    { name: 'value', type: 'number', default: 512 },
    { name: 'inMin', type: 'number', default: 0 },
    { name: 'inMax', type: 'number', default: 1023 },
    { name: 'outMin', type: 'number', default: 0 },
    { name: 'outMax', type: 'number', default: 255 },
  ] },
  time_millis: { category: 'timing', title: 'Chronomètre (millis)', color: 'delay', fields: [
    { name: 'mode', type: 'select', options: ['now', 'elapsed'] },
    { name: 'from', type: 'number', default: 0, unit: 'ms' },
  ] },
  serial_read: { category: 'serial', title: 'Lire port série', color: 'serial', fields: [
    { name: 'mode', type: 'select', options: ['available', 'read'] },
  ] },
  buzzer: { category: 'actuators', title: 'Buzzer (tone)', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [8, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13] },
    { name: 'mode', type: 'select', options: ['timed', 'continuous', 'stop'] },
    { name: 'frequency', type: 'number', default: 440, min: 1, unit: 'Hz' },
    { name: 'duration', type: 'number', default: 500, min: 0, unit: 'ms' },
  ] },
  pin_mode: { category: 'pins', title: 'Configurer Broche', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [13, 9, 6, 3, 2] }, { name: 'mode', type: 'select', options: ['OUTPUT', 'INPUT', 'INPUT_PULLUP'] },
  ] },
  digital_write: { category: 'pins', title: 'Ecrire Broche Numérique', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [13, 9, 2] }, { name: 'state', type: 'select', options: ['HIGH', 'LOW'] },
  ] },
  analog_write: { category: 'pins', title: 'Ecrire PWM / Gradation', color: 'io', fields: [
    { name: 'pin', type: 'select', options: [9, 6, 5, 3] }, { name: 'val', type: 'number', default: 128, min: 0, max: 255 },
  ] },
  delay: { category: 'timing', title: 'Attendre (Pause)', color: 'delay', fields: [
    { name: 'ms', type: 'number', default: 1000, min: 0, unit: 'ms' },
  ] },
  serial_begin: { category: 'serial', title: 'Initialiser Moniteur Série', color: 'serial', fields: [
    { name: 'baud', type: 'select', options: [9600, 115200], unit: 'bauds' },
  ] },
  serial_print: { category: 'serial', title: 'Afficher sur Moniteur Série', color: 'serial', fields: [
    { name: 'msg', type: 'text', default: 'Bonjour Arduino!' },
  ] },
  servo_write: { category: 'actuators', title: 'Pivoter Servomoteur', color: 'servo', fields: [
    { name: 'pin', type: 'select', options: [6, 9] }, { name: 'angle', type: 'number', default: 90, min: 0, max: 180, unit: '°' },
  ] },
  matrix_draw: { category: 'led', title: 'Matrice LED 8x8', color: 'matrix', fields: [
    { name: 'pattern', type: 'select', options: ['Coeur', 'Sourire', 'Triste', 'Croix', 'Flèche', 'Plein', 'Vide'] },
    { name: 'brightness', type: 'number', default: 8, min: 1, max: 15 },
  ] },
  matrix_custom: { category: 'led', title: 'Matrice LED 8x8 Custom', color: 'matrix', fields: [
    { name: 'name', type: 'text', default: 'MonMotif' }, { name: 'grid', type: 'matrix_grid', default: Array(64).fill(0) },
  ] },
  random_number: { category: 'math', title: 'Nombre aléatoire', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ['max', 'range'] },
    { name: 'min', type: 'number', default: 0 },
    { name: 'max', type: 'number', default: 100 },
  ] },
  math_function: { category: 'math', title: 'Fonctions mathématiques', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ['abs', 'min', 'max', 'sqrt', 'pow', 'round'] },
    { name: 'value', type: 'number', default: 4 },
    { name: 'other', type: 'number', default: 2 },
  ] },
  constrain_value: { category: 'math', title: 'Limiter une valeur', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ['long', 'float'] },
    { name: 'value', type: 'number', default: 90 },
    { name: 'min', type: 'number', default: 0 },
    { name: 'max', type: 'number', default: 180 },
  ] },
  array_data: { category: 'variables', title: 'Tableau', color: 'variable', fields: [
    { name: 'mode', type: 'select', options: ['declare', 'get', 'set'] },
    { name: 'name', type: 'text', default: 'mesValeurs' },
    { name: 'size', type: 'number', default: 8, min: 1, max: 64 },
    { name: 'index', type: 'number', default: 0 },
    { name: 'value', type: 'number', default: 0 },
  ] },
  time_micros: { category: 'timing', title: 'Chronomètre (micros)', color: 'delay', fields: [
    { name: 'mode', type: 'select', options: ['now', 'elapsed'] },
    { name: 'from', type: 'number', default: 0, unit: 'µs' },
  ] },
  pulse_measure: { category: 'sensors', title: 'Mesurer une impulsion', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ['HIGH', 'LOW'] },
    { name: 'pin', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13] },
    { name: 'timeout', type: 'number', default: 1000000, min: 1, unit: 'µs' },
  ] },
  serial_available: { category: 'serial', title: 'Données série disponibles', color: 'serial', fields: [
    { name: 'mode', type: 'select', options: ['count', 'boolean'] },
  ] },
  button_debounce: { category: 'inputs', title: 'Bouton avec anti-rebond', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ['state', 'pressed', 'released'] },
    { name: 'pin', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13] },
    { name: 'activeLevel', type: 'select', options: ['LOW','HIGH'] },
    { name: 'interval', type: 'number', default: 40, min: 1, unit: 'ms' },
  ] },
  eeprom_memory: { category: 'variables', title: 'Mémoire EEPROM', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ['read', 'write', 'update'] },
    { name: 'address', type: 'number', default: 0, min: 0, max: 1023 },
    { name: 'value', type: 'number', default: 42, min: 0, max: 255 },
  ] },
  i2c_bus: { category: 'buses', title: 'Communication I²C', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ['begin', 'write', 'read'] },
    { name: 'address', type: 'number', default: 72, min: 1, max: 127 },
    { name: 'value', type: 'number', default: 10, min: 0, max: 255 },
  ] },

  switch_control: { category: 'conditions', title: 'Sélection multiple (switch)', color: 'logic', type: 'container', fields: [
    { name: 'value', type: 'number', default: 0 }
  ] },
  switch_branch: { category: 'conditions', title: 'Cas (case / default)', color: 'logic', type: 'container', fields: [
    { name: 'mode', type: 'select', options: ["case","default"] },
    { name: 'value', type: 'number', default: 0 }
  ] },
  loop_control: { category: 'loops', title: 'Contrôle de boucle', color: 'delay', fields: [
    { name: 'mode', type: 'select', options: ["break","continue"] }
  ] },
  nonblocking_timer: { category: 'timing', title: 'Temporisateur non bloquant', color: 'delay', type: 'container', fields: [
    { name: 'mode', type: 'select', options: ["every","after","reset"] },
    { name: 'interval', type: 'number', default: 500, min: 1, unit: 'ms' }
  ] },
  external_interrupt: { category: 'inputs', title: 'Interruption externe', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ["attach","detach","count"] },
    { name: 'pin', type: 'select', options: [2,3] },
    { name: 'edge', type: 'select', options: ["RISING","FALLING","CHANGE","LOW"] }
  ] },
  ultrasonic_distance: { category: 'sensors', title: 'Distance ultrason HC-SR04', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ["cm","mm","inches"] },
    { name: 'trig', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13] },
    { name: 'echo', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13], default: 3 },
    { name: 'timeout', type: 'number', default: 30000, min: 1, unit: 'µs' }
  ] },
  bit_manipulation: { category: 'bits', title: 'Manipulation de bits', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ["read","set","clear","toggle","shl","shr"] },
    { name: 'value', type: 'number', default: 5 },
    { name: 'index', type: 'number', default: 1 }
  ] },
  spi_bus: { category: 'buses', title: 'Bus SPI', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ["begin","transfer","configure","end"] },
    { name: 'value', type: 'number', default: 42 },
    { name: 'clockMode', type: 'select', options: [0,1,2,3] }
  ] },
  lcd_i2c: { category: 'lcd_text', title: 'Écran LCD I²C', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ["begin","print","cursor","clear","backlight"] },
    { name: 'address', type: 'number', default: 39 },
    { name: 'columns', type: 'select', options: [16,20] },
    { name: 'message', type: 'text', default: "Bonjour !" },
    { name: 'column', type: 'number', default: 0 },
    { name: 'row', type: 'number', default: 0 },
    { name: 'state', type: 'select', options: ["on","off"] }
  ] },
  dc_motor: { category: 'actuators', title: 'Moteur DC (pont en H)', color: 'servo', fields: [
    { name: 'mode', type: 'select', options: ["forward","reverse","coast","brake","speed"] },
    { name: 'in1', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13], default: 7 },
    { name: 'in2', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13], default: 8 },
    { name: 'pwm', type: 'select', options: [3,5,6,9,10,11], default: 9 },
    { name: 'speed', type: 'number', default: 180 }
  ] },
  shift_register: { category: 'pins', title: 'Registre 74HC595', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ["write","set","clear","reset"] },
    { name: 'dataPin', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13], default: 8 },
    { name: 'clockPin', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13], default: 12 },
    { name: 'latchPin', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13], default: 11 },
    { name: 'value', type: 'number', default: 170 },
    { name: 'index', type: 'number', default: 0 }
  ] },
  bitwise_logic: { category: 'bits', title: 'Logique bit à bit (| et &)', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ["or","and"] },
    { name: 'left', type: 'number', default: 5 },
    { name: 'right', type: 'number', default: 3 }
  ] },
  type_converter: { category: 'bits', title: 'Convertisseur de types', color: 'operation', fields: [
    { name: 'mode', type: 'select', options: ["int","long","float","double","bool","char","byte"] },
    { name: 'value', type: 'number', default: 25.5 }
  ] },
  analog_joystick: { category: 'inputs', title: 'Joystick analogique', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ["x","y","direction","button","angle"] },
    { name: 'xPin', type: 'select', options: ["A0","A1","A2","A3"] },
    { name: 'yPin', type: 'select', options: ["A0","A1","A2","A3"], default: 'A1' },
    { name: 'buttonPin', type: 'select', options: [2,3,4,5,6,7,8], default: 2 },
    { name: 'deadzone', type: 'number', default: 80, min: 0, max: 511 }
  ] },
  rotary_encoder: { category: 'inputs', title: 'Encodeur rotatif', color: 'io', fields: [
    { name: 'mode', type: 'select', options: ["position","direction","increment","reset"] },
    { name: 'pinA', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13], default: 2 },
    { name: 'pinB', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13], default: 3 }
  ] },
  stepper_motor: { category: 'actuators', title: 'Moteur pas à pas', color: 'servo', fields: [
    { name: 'mode', type: 'select', options: ["setup","forward","backward","position","speed","stop","busy"] },
    { name: 'stepPin', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13], default: 4 },
    { name: 'dirPin', type: 'select', options: [2,3,4,5,6,7,8,9,10,11,12,13], default: 5 },
    { name: 'steps', type: 'number', default: 200 },
    { name: 'speed', type: 'number', default: 200, min: 1, max: 2000 }
  ] },
  neopixel_strip: { category: 'led', title: 'LED RGB WS2812', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ["begin","pixel","fill","brightness","show","clear","rainbow"] },
    { name: 'count', type: 'number', default: 8, min: 1, max: 32 },
    { name: 'index', type: 'number', default: 0, min: 0, max: 31 },
    { name: 'red', type: 'number', default: 255, min: 0, max: 255 },
    { name: 'green', type: 'number', default: 50, min: 0, max: 255 },
    { name: 'blue', type: 'number', default: 0, min: 0, max: 255 },
    { name: 'brightness', type: 'number', default: 128, min: 0, max: 255 }
  ] },
  lcd_value: { category: 'lcd_text', title: 'Valeur dynamique LCD', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ['integer','decimal','boolean','percent','label'] },
    { name: 'value', type: 'number', default: 42 },
    { name: 'label', type: 'text', default: 'Valeur : ' },
    { name: 'precision', type: 'number', default: 2, min: 0, max: 6 }
  ] },
  lcd_format: { category: 'lcd_text', title: 'Formatage du texte LCD', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ['left','center','right','pad','truncate'] },
    { name: 'text', type: 'text', default: 'Arduino' },
    { name: 'width', type: 'number', default: 16, min: 1, max: 20 },
    { name: 'fill', type: 'text', default: ' ' }
  ] },
  lcd_glyph: { category: 'lcd_custom', title: 'Caractère personnalisé LCD', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ['define','show','modify'] },
    { name: 'slot', type: 'number', default: 0, min: 0, max: 7 },
    { name: 'grid', type: 'matrix_grid', default: [1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0] }
  ] },
  lcd_progress: { category: 'lcd_widgets', title: 'Barre de progression LCD', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ['percent','ratio','indeterminate','clear'] },
    { name: 'value', type: 'number', default: 50 },
    { name: 'maximum', type: 'number', default: 100, min: 1 },
    { name: 'width', type: 'number', default: 12, min: 1, max: 20 }
  ] },
  lcd_menu: { category: 'lcd_widgets', title: 'Menu interactif LCD', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ['define','next','previous','select','selected'] },
    { name: 'entries', type: 'text', default: 'Accueil|Mesures|Options' }
  ] },
  lcd_page: { category: 'lcd_widgets', title: 'Gestion des pages LCD', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ['define','show','next','previous','current'] },
    { name: 'entries', type: 'text', default: 'Accueil|Capteurs|Configuration' },
    { name: 'index', type: 'number', default: 0, min: 0, max: 7 }
  ] },
  lcd_scroll: { category: 'lcd_text', title: 'Défilement de texte LCD', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ['left','right','auto','pause','stop'] },
    { name: 'text', type: 'text', default: 'Bienvenue sur ArduinoBlock' },
    { name: 'interval', type: 'number', default: 300, min: 50, max: 10000, unit: 'ms' }
  ] },
  lcd_cursor: { category: 'lcd_custom', title: 'Curseur avancé LCD', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ['show','hide','blink','solid'] }
  ] },
  lcd_region: { category: 'lcd_text', title: 'Gestion des zones LCD', color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ['write_line','clear_line','replace','update_if_changed'] },
    { name: 'text', type: 'text', default: 'Temp: 24 C' },
    { name: 'row', type: 'number', default: 0, min: 0, max: 3 },
    { name: 'column', type: 'number', default: 0, min: 0, max: 19 },
    { name: 'width', type: 'number', default: 16, min: 1, max: 20 }
  ] },
  lcd_indicator: { category: 'lcd_widgets', title: "Indicateurs d'état LCD", color: 'matrix', fields: [
    { name: 'mode', type: 'select', options: ['battery','signal','boolean','alert','temperature'] },
    { name: 'value', type: 'number', default: 75 },
    { name: 'row', type: 'number', default: 0, min: 0, max: 3 },
    { name: 'column', type: 'number', default: 0, min: 0, max: 19 }
  ] },
  state_machine: { category: 'state_machines', title: 'Machine à états', color: 'logic', type: 'container', fields: [
    { name: 'initial', type: 'number', default: 0 }
  ] },
  state_branch: { category: 'state_machines', title: 'État de machine', color: 'logic', type: 'container', fields: [
    { name: 'mode', type: 'select', options: ["active","enter","exit"] },
    { name: 'state', type: 'number', default: 0 }
  ] },
  state_transition: { category: 'state_machines', title: "Transition d'état", color: 'logic', fields: [
    { name: 'mode', type: 'select', options: ["set","reset","current"] },
    { name: 'state', type: 'number', default: 1 }
  ] },
}

export const categoryFamilies: { key: CategoryFamily; label: string; icon: string; color: string }[] = [
  { key: 'programming', label: 'Programmation & logique', icon: 'code', color: 'iconStructure' },
  { key: 'data', label: 'Données & opérations', icon: 'database', color: 'iconOperations' },
  { key: 'hardware', label: 'Matériel & contrôle', icon: 'microchip', color: 'iconIo' },
  { key: 'display', label: 'Affichage & interfaces', icon: 'desktop', color: 'iconMatrix' },
  { key: 'communication', label: 'Communications', icon: 'tower-broadcast', color: 'iconSerial' },
]

export const categories: { key: BlockCategory; label: string; icon: string; family: CategoryFamily }[] = [
  { key: 'program', label: 'Programme', icon: 'play', family: 'programming' },
  { key: 'conditions', label: 'Conditions', icon: 'code-branch', family: 'programming' },
  { key: 'loops', label: 'Boucles', icon: 'repeat', family: 'programming' },
  { key: 'functions', label: 'Fonctions', icon: 'code', family: 'programming' },
  { key: 'state_machines', label: 'Machines à états', icon: 'diagram-project', family: 'programming' },
  { key: 'variables', label: 'Variables & mémoire', icon: 'database', family: 'data' },
  { key: 'math', label: 'Mathématiques', icon: 'calculator', family: 'data' },
  { key: 'logic', label: 'Logique & comparaisons', icon: 'not-equal', family: 'data' },
  { key: 'bits', label: 'Bits & conversions', icon: 'microchip', family: 'data' },
  { key: 'timing', label: 'Temps & temporisation', icon: 'clock', family: 'hardware' },
  { key: 'pins', label: 'Broches & E/S', icon: 'plug', family: 'hardware' },
  { key: 'inputs', label: 'Commandes & événements', icon: 'gamepad', family: 'hardware' },
  { key: 'sensors', label: 'Capteurs & mesures', icon: 'ruler', family: 'hardware' },
  { key: 'actuators', label: 'Actionneurs & moteurs', icon: 'gears', family: 'hardware' },
  { key: 'led', label: 'LED & matrices', icon: 'border-all', family: 'display' },
  { key: 'lcd_text', label: 'LCD — Écriture & texte', icon: 'font', family: 'display' },
  { key: 'lcd_widgets', label: 'LCD — Widgets & navigation', icon: 'table-cells', family: 'display' },
  { key: 'lcd_custom', label: 'LCD — Personnalisation', icon: 'paintbrush', family: 'display' },
  { key: 'serial', label: 'Communication série', icon: 'terminal', family: 'communication' },
  { key: 'buses', label: 'Bus de communication', icon: 'network-wired', family: 'communication' },
]

export const childActionKeys: BlockKey[] = ['function_call', 'function_return', 'param', 'if', 'else_if', 'else', 'variable', 'constant', 'pin_mode', 'digital_write', 'analog_write', 'matrix_draw', 'delay', 'serial_begin', 'serial_print', 'servo_write', 'analog_read', 'digital_read', 'for_loop', 'while_loop', 'op_compare', 'op_logic', 'op_map', 'time_millis', 'serial_read', 'buzzer', 'random_number', 'math_function', 'constrain_value', 'array_data', 'time_micros', 'pulse_measure', 'serial_available', 'button_debounce', 'eeprom_memory', 'i2c_bus', 'switch_control', 'switch_branch', 'loop_control', 'nonblocking_timer', 'external_interrupt', 'ultrasonic_distance', 'bit_manipulation', 'spi_bus', 'lcd_i2c', 'dc_motor', 'shift_register', 'bitwise_logic', 'type_converter', 'analog_joystick', 'rotary_encoder', 'stepper_motor', 'neopixel_strip', 'state_machine', 'state_branch', 'state_transition', 'lcd_value', 'lcd_format', 'lcd_glyph', 'lcd_progress', 'lcd_menu', 'lcd_page', 'lcd_scroll', 'lcd_cursor', 'lcd_region', 'lcd_indicator']

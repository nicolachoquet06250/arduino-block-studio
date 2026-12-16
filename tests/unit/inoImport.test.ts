import { describe, expect, it } from 'vitest'
import { parseIno } from '~/services/inoImport'
import { generateArduinoCode } from '~/services/arduinoCode'
import { createExample } from '#shared/data/examples'
import type { Block } from '#shared/types/blocks'

function flatten(blocks: Block[]): Block[] {
  return blocks.flatMap(block => [block, ...flatten(block.children)])
}
function findAll(blocks: Block[], key: Block['key']): Block[] {
  return flatten(blocks).filter(block => block.key === key)
}
function findOne(blocks: Block[], key: Block['key']): Block {
  const found = findAll(blocks, key)
  if (!found.length) throw new Error(`bloc ${key} introuvable`)
  return found[0]!
}

describe('SPEC-66: import .ino', () => {
  it('ino import: generated blink sketch round-trips without loss', () => {
    for (const example of ['blink', 'potentiometer', 'matrix', 'buzzer', 'serial', 'lcd_hello_world'] as const) {
      const original = createExample(example)
      const sketch = generateArduinoCode(original)
      const result = parseIno(sketch)
      expect(result.error).toBeUndefined()
      expect(result.untranslated).toEqual([])
      expect(generateArduinoCode(result.blocks)).toBe(sketch)
    }
    const blink = parseIno(generateArduinoCode(createExample('blink')))
    expect(findAll(blink.blocks, 'setup')).toHaveLength(1)
    expect(findAll(blink.blocks, 'loop')).toHaveLength(1)
    expect(findAll(blink.blocks, 'pin_mode')).toHaveLength(1)
    expect(findAll(blink.blocks, 'digital_write')).toHaveLength(2)
    expect(findAll(blink.blocks, 'delay')).toHaveLength(2)
    expect(blink.translatedCount).toBe(7)
  })

  it('ino import: pin and serial calls map to block fields', () => {
    const result = parseIno(`#include <Arduino.h>
void setup() {
  pinMode(13, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(2, INPUT_PULLUP);
  Serial.begin(9600);
  Serial.begin(57600);
}
void loop() {
  digitalWrite(13, HIGH);
  analogWrite(9, 128);
  delay(500);
  Serial.println("Bonjour");
  Serial.println(analogRead(A0));
}
`)
    expect(result.error).toBeUndefined()
    expect(result.untranslated).toEqual([])
    const pinModes = findAll(result.blocks, 'pin_mode')
    expect(pinModes).toHaveLength(3)
    expect(pinModes[0]!.fields).toMatchObject({ pin: 13, mode: 'OUTPUT' })
    expect(pinModes[1]!.fields).toMatchObject({ pin: 7, mode: 'OUTPUT' })
    expect(pinModes[2]!.fields).toMatchObject({ pin: 2, mode: 'INPUT_PULLUP' })
    expect(findOne(result.blocks, 'digital_write').fields).toMatchObject({ pin: 13, state: 'HIGH' })
    expect(findOne(result.blocks, 'analog_write').fields).toMatchObject({ pin: 9, val: 128 })
    expect(findOne(result.blocks, 'delay').fields).toMatchObject({ ms: 500 })
    const serialBegins = findAll(result.blocks, 'serial_begin')
    expect(serialBegins.map(block => block.fields.baud)).toEqual([9600, 57600])
    const prints = findAll(result.blocks, 'serial_print')
    expect(prints).toHaveLength(2)
    expect(prints[0]!.fields.msg).toBe('Bonjour')
    expect(prints[1]!.fields.msg).toEqual({ kind: 'builtin', key: 'analog_read', args: { pin: 'A0' } })
    // Broche et débit hors options de la palette : conservés, avec avertissement.
    expect(result.warnings.some(w => w.message.includes('Broche 7'))).toBe(true)
    expect(result.warnings.some(w => w.message.includes('57600'))).toBe(true)
    // Second sketch : builtins d'expressions, périphériques et helpers générés en expression.
    const result2 = parseIno(`#include <Arduino.h>
#include <Servo.h>
#include <Wire.h>
#include <EEPROM.h>
#include <LiquidCrystal_I2C.h>
#define BROCHE_LED 13
#define FACTEUR 1.5
Servo monServo;
LiquidCrystal_I2C lcd(0x27, 20, 4);
int a = 5;
int b = 3;
bool actif = true;
char lettre = 'A';
byte octet = 0xFF;
int binaire = 0b101;
unsigned long gros = 100UL;
float expo = 1e3;
double precis = 2.5;
void setup() {
  pinMode(BROCHE_LED, OUTPUT);
  tone(6, 440);
  tone(6, 880, 200);
  noTone(6);
  analogWrite(9, 300);
  monServo.attach(9);
  monServo.write(90);
  lcd.init();
  lcd.backlight();
  lcd.noBacklight();
  lcd.clear();
  lcd.home();
  lcd.setCursor(0, 1);
  lcd.print("Texte");
  Wire.begin();
  Wire.beginTransmission(72);
  Wire.write(5);
  Wire.endTransmission();
  EEPROM.write(0, 42);
  EEPROM.update(1, 7);
  EEPROM.get(2, a);
  EEPROM.put(3, 9);
  Serial.begin(115200);
  Serial.print("Val=" + String(analogRead(A0)));
  Serial.print("a\\nb");
}
void loop() {
  int lecture = analogRead(A0);
  bool appui = digitalRead(2);
  unsigned long t = millis();
  unsigned long u = micros();
  long m = map(lecture, 0, 1023, 0, 255);
  long r1 = random(10);
  long r2 = random(1, 10);
  float racine = sqrt(2.0);
  float arrondi = round(2.4);
  float mini = min(1.0, 2.0);
  float maxi = max(1.0, 2.0);
  float puis = pow(2.0, 3.0);
  float absv = abs(-5);
  long contraint = constrain(5, 0, 10);
  unsigned long duree = pulseIn(2, HIGH);
  unsigned long duree2 = pulseIn(2, LOW, 20000);
  bool bit = bitRead(5, 1);
  unsigned long bits = bitSet(5, 2);
  unsigned long bits2 = bitClear(5, 2);
  unsigned long bits3 = bitWrite(5, 2, 1);
  unsigned long decal = a << 2;
  unsigned long decal2 = a >> 1;
  unsigned long et = a & 3;
  unsigned long ou = a | 4;
  bool comp = a > b;
  bool logi = (a > 0) && (b < 10);
  bool logi2 = (a > 0) || (b < 10);
  bool non = !actif;
  int neg = -5;
  int pos = +5;
  float conv = (float)3;
  int conv2 = (int)3.7;
  int dispo = Serial.available();
  int lu = Serial.read();
  int mem = EEPROM.read(0);
  bool deb = ab_debounce(2, true, 50, 1);
  float mf = ab_mapFloat(1.5, 0, 10, 0, 255);
  double md = ab_mapDouble(1.5, 0, 10, 0, 255);
  bool occup = ab_stepperBusy();
  int i2cv = ab_i2cRead(72);
  byte spi = ab_spiTransfer(85);
  unsigned long irq = ab_irqRead(2);
  long dist = ab_ultrasonic(7, 8, 30000, 0);
  int joy = ab_joystick(0, 0, 1, 2, 10);
  long enc = ab_encoder(2, 3, 0);
  a++;
  b--;
  ++a;
  --b;
  a += 2;
  a -= 1;
  a *= 2;
  a /= 2;
  a %= 3;
  delay(a);
}
`)
    expect(result2.error).toBeUndefined()
    expect(result2.untranslated).toEqual([])
    expect(result2.warnings.some(w => w.message.includes('analogWrite 300'))).toBe(true)
    expect(result2.warnings.some(w => w.message.includes('EEPROM.get'))).toBe(true)
    expect(result2.warnings.some(w => w.message.includes('EEPROM.put'))).toBe(true)
    const buzzers = findAll(result2.blocks, 'buzzer')
    expect(buzzers.map(block => block.fields.mode)).toEqual(['continuous', 'timed', 'stop'])
    expect(buzzers[1]!.fields).toMatchObject({ frequency: 880, duration: 200 })
    expect(findAll(result2.blocks, 'servo_write')).toHaveLength(1)
    expect(findOne(result2.blocks, 'servo_write').fields).toMatchObject({ pin: 9, angle: 90 })
    const lcdBlocks = findAll(result2.blocks, 'lcd_i2c')
    expect(lcdBlocks.map(block => block.fields.mode)).toEqual(['begin', 'backlight', 'backlight', 'clear', 'cursor', 'cursor', 'print'])
    expect(lcdBlocks[1]!.fields.state).toBe('on')
    expect(lcdBlocks[2]!.fields.state).toBe('off')
    expect(findAll(result2.blocks, 'i2c_bus').map(block => block.fields.mode)).toEqual(['begin', 'write'])
    expect(findAll(result2.blocks, 'eeprom_memory').map(block => block.fields.mode)).toEqual(['write', 'update', 'read', 'write'])
    expect(findAll(result2.blocks, 'serial_print').map(block => block.fields.msg)).toEqual(['Val={A0}', 'a\nb'])
    const vars = findAll(result2.blocks, 'variable')
    const byName = new Map(vars.filter(block => block.fields.mode === 'init').map(block => [String(block.fields.name), block]))
    expect(byName.get('lettre')!.fields).toMatchObject({ dataType: 'char', value: 65 })
    expect(byName.get('octet')!.fields).toMatchObject({ dataType: 'byte', value: 255 })
    expect(byName.get('binaire')!.fields).toMatchObject({ value: 5 })
    expect(byName.get('gros')!.fields).toMatchObject({ dataType: 'unsigned long', value: 100 })
    expect(byName.get('expo')!.fields).toMatchObject({ dataType: 'float', value: 1000 })
    expect(byName.get('precis')!.fields).toMatchObject({ dataType: 'double', value: 2.5 })
    expect(byName.get('neg')!.fields).toMatchObject({ value: -5 })
    expect(byName.get('conv')!.fields.value).toMatchObject({ kind: 'builtin', key: 'type_converter' })
    expect(byName.get('conv2')!.fields.value).toMatchObject({ kind: 'builtin', key: 'type_converter' })
    expect(byName.get('decal')!.fields.value).toMatchObject({ kind: 'builtin', key: 'bit_manipulation', args: { mode: 'shl' } })
    expect(byName.get('decal2')!.fields.value).toMatchObject({ kind: 'builtin', key: 'bit_manipulation', args: { mode: 'shr' } })
    expect(byName.get('et')!.fields.value).toMatchObject({ kind: 'builtin', key: 'bitwise_logic', args: { mode: 'and' } })
    expect(byName.get('ou')!.fields.value).toMatchObject({ kind: 'builtin', key: 'bitwise_logic', args: { mode: 'or' } })
    expect(byName.get('comp')!.fields.value).toMatchObject({ kind: 'builtin', key: 'op_compare' })
    expect(byName.get('logi')!.fields.value).toMatchObject({ kind: 'builtin', key: 'op_logic', args: { mode: 'and' } })
    expect(byName.get('logi2')!.fields.value).toMatchObject({ kind: 'builtin', key: 'op_logic', args: { mode: 'or' } })
    expect(byName.get('non')!.fields.value).toMatchObject({ kind: 'builtin', key: 'op_logic', args: { mode: 'not' } })
    expect(byName.get('lecture')!.fields.value).toMatchObject({ kind: 'builtin', key: 'analog_read' })
    expect(byName.get('appui')!.fields.value).toMatchObject({ kind: 'builtin', key: 'digital_read' })
    expect(byName.get('t')!.fields.value).toMatchObject({ kind: 'builtin', key: 'time_millis' })
    expect(byName.get('u')!.fields.value).toMatchObject({ kind: 'builtin', key: 'time_micros' })
    expect(byName.get('m')!.fields.value).toMatchObject({ kind: 'builtin', key: 'op_map', args: { mode: 'long' } })
    expect(byName.get('r1')!.fields.value).toMatchObject({ kind: 'builtin', key: 'random_number', args: { mode: 'max' } })
    expect(byName.get('r2')!.fields.value).toMatchObject({ kind: 'builtin', key: 'random_number', args: { mode: 'range' } })
    expect(byName.get('racine')!.fields.value).toMatchObject({ kind: 'builtin', key: 'math_function', args: { mode: 'sqrt' } })
    expect(byName.get('contraint')!.fields.value).toMatchObject({ kind: 'builtin', key: 'constrain_value', args: { mode: 'long' } })
    expect(byName.get('duree')!.fields.value).toMatchObject({ kind: 'builtin', key: 'pulse_measure', args: { mode: 'HIGH', timeout: 1000000 } })
    expect(byName.get('duree2')!.fields.value).toMatchObject({ kind: 'builtin', key: 'pulse_measure', args: { mode: 'LOW', timeout: 20000 } })
    expect(byName.get('bit')!.fields.value).toMatchObject({ kind: 'builtin', key: 'bit_manipulation', args: { mode: 'read' } })
    expect(byName.get('dispo')!.fields.value).toMatchObject({ kind: 'builtin', key: 'serial_available' })
    expect(byName.get('lu')!.fields.value).toMatchObject({ kind: 'builtin', key: 'serial_read', args: { mode: 'read' } })
    expect(byName.get('mem')!.fields.value).toMatchObject({ kind: 'builtin', key: 'eeprom_memory', args: { mode: 'read' } })
    expect(byName.get('deb')!.fields.value).toMatchObject({ kind: 'builtin', key: 'button_debounce', args: { mode: 'pressed' } })
    expect(byName.get('mf')!.fields.value).toMatchObject({ kind: 'builtin', key: 'op_map', args: { mode: 'float' } })
    expect(byName.get('md')!.fields.value).toMatchObject({ kind: 'builtin', key: 'op_map', args: { mode: 'double' } })
    expect(byName.get('occup')!.fields.value).toMatchObject({ kind: 'builtin', key: 'stepper_motor', args: { mode: 'busy' } })
    expect(byName.get('i2cv')!.fields.value).toMatchObject({ kind: 'builtin', key: 'i2c_bus', args: { mode: 'read' } })
    expect(byName.get('spi')!.fields.value).toMatchObject({ kind: 'builtin', key: 'spi_bus', args: { mode: 'transfer' } })
    expect(byName.get('irq')!.fields.value).toMatchObject({ kind: 'builtin', key: 'external_interrupt', args: { mode: 'count' } })
    expect(byName.get('dist')!.fields.value).toMatchObject({ kind: 'builtin', key: 'ultrasonic_distance', args: { mode: 'cm' } })
    expect(byName.get('joy')!.fields.value).toMatchObject({ kind: 'builtin', key: 'analog_joystick', args: { mode: 'x' } })
    expect(byName.get('enc')!.fields.value).toMatchObject({ kind: 'builtin', key: 'rotary_encoder', args: { mode: 'position' } })
    const assigns = vars.filter(block => block.fields.mode === 'assign' && ['a', 'b'].includes(String(block.fields.name)))
    expect(assigns).toHaveLength(9)
    // Troisième sketch : modes alternatifs des helpers et erreurs d'expressions.
    const result3 = parseIno(`int a = 5;
int b = 3;
bool actif = true;
void rien() {}
int doubler2(int x) {
  return x * 2;
}
void setup() {}
void loop() {
  int joyY = ab_joystick(1, 0, 1, 2, 10);
  int joyD = ab_joystick(2, 0, 1, 2, 10);
  bool joyB = ab_joystick(3, 0, 1, 2, 10);
  float joyA = ab_joystick(4, 0, 1, 2, 10);
  long encD = ab_encoder(2, 3, 1);
  long encI = ab_encoder(2, 3, 2);
  long distMm = ab_ultrasonic(7, 8, 30000, 1);
  long distIn = ab_ultrasonic(7, 8, 30000, 2);
  bool debR = ab_debounce(2, false, 50, 2);
  bool debS = ab_debounce(2, true, 50, 0);
  unsigned long irq2 = ab_irqRead(3);
  byte spi2 = ab_spiTransfer(0);
  int i2c2 = ab_i2cRead(0x27);
  bool c1 = (a == b);
  bool c2 = (a != b);
  bool c3 = (a >= b);
  bool c4 = (a <= b);
  int neg2 = -a;
  bool not2 = !true;
  int p5 = (int)b;
}
`)
    expect(result3.error).toBeUndefined()
    expect(result3.untranslated).toEqual([])
    const vars3 = findAll(result3.blocks, 'variable')
    const byName3 = new Map(vars3.filter(block => block.fields.mode === 'init').map(block => [String(block.fields.name), block]))
    expect(byName3.get('joyY')!.fields.value).toMatchObject({ kind: 'builtin', key: 'analog_joystick', args: { mode: 'y' } })
    expect(byName3.get('joyD')!.fields.value).toMatchObject({ kind: 'builtin', key: 'analog_joystick', args: { mode: 'direction' } })
    expect(byName3.get('joyB')!.fields.value).toMatchObject({ kind: 'builtin', key: 'analog_joystick', args: { mode: 'button' } })
    expect(byName3.get('joyA')!.fields.value).toMatchObject({ kind: 'builtin', key: 'analog_joystick', args: { mode: 'angle' } })
    expect(byName3.get('encD')!.fields.value).toMatchObject({ kind: 'builtin', key: 'rotary_encoder', args: { mode: 'direction' } })
    expect(byName3.get('encI')!.fields.value).toMatchObject({ kind: 'builtin', key: 'rotary_encoder', args: { mode: 'increment' } })
    expect(byName3.get('distMm')!.fields.value).toMatchObject({ kind: 'builtin', key: 'ultrasonic_distance', args: { mode: 'mm' } })
    expect(byName3.get('distIn')!.fields.value).toMatchObject({ kind: 'builtin', key: 'ultrasonic_distance', args: { mode: 'inches' } })
    expect(byName3.get('debR')!.fields.value).toMatchObject({ kind: 'builtin', key: 'button_debounce', args: { mode: 'released', activeLevel: 'LOW' } })
    expect(byName3.get('debS')!.fields.value).toMatchObject({ kind: 'builtin', key: 'button_debounce', args: { mode: 'state' } })
    expect(byName3.get('i2c2')!.fields.value).toMatchObject({ kind: 'builtin', key: 'i2c_bus', args: { mode: 'read', address: 39 } })
    expect(byName3.get('neg2')!.fields.value).toMatchObject({ kind: 'operation', operator: '-', left: 0 })
    expect(byName3.get('p5')!.fields.value).toMatchObject({ kind: 'builtin', key: 'type_converter' })
    const result4 = parseIno(`int a = 5;
int b = 3;
int arr[2] = {1, 2};
int arr2[2] = {1, 2};
void rien() {}
int doubler2(int x) {
  return x * 2;
}
void setup() {}
void loop() {
  int x1 = analogRead(2, 3);
  int x2 = digitalRead(2, 3);
  unsigned long x3 = millis(1);
  long x4 = map(1, 2, 3, 4);
  long x5 = random(1, 2, 3);
  float x6 = abs(1, 2);
  long x7 = constrain(1, 2);
  unsigned long x8 = pulseIn(2);
  bool x9 = bitRead(5);
  int x10 = analogRead(9);
  bool x11 = digitalRead(20);
  int x12 = analogRead(A6);
  int y = String(1, 2);
  int z = foo(1);
  int w = rien();
  int v = doubler2(1, 2);
  int u = doubler2(1.5);
  int t1 = a ^ b;
  int t2 = ~a;
  bool t3 = a && 1;
  int t4 = a + "x";
  int t5 = obj.champ;
  int t6 = arr3[1];
  int t7 = arr2[1.5];
  int s1 = Serial.write(65);
  int s2 = Serial.read(1);
  int s3 = Serial.available(1);
  int e12 = EEPROM.write(0);
  int e13 = EEPROM.get(0);
  int e14 = EEPROM.inconnu(0);
  int m1 = Wire.read();
  float e1 = ab_debounce(2, true, 50);
  float e2 = ab_mapFloat(1, 2, 3, 4);
  bool e3 = ab_stepperBusy(1);
  int e4 = ab_i2cRead(1, 2);
  byte e5 = ab_spiTransfer(1, 2);
  unsigned long e6 = ab_irqRead(2, 3);
  long e7 = ab_ultrasonic(7, 8, 30000);
  int e8 = ab_joystick(0, 0, 1, 2);
  long e9 = ab_encoder(2, 3);
  int e11 = ab_inconnu(1);
  int p1 = a++;
  int p2 = (a = 5);
  int p4 = (int)"abc";
}
`)
    expect(result4.error).toBeUndefined()
    const reasons4 = result4.untranslated.map(entry => entry.reason)
    for (const reason of [
      'analogRead() : un argument attendu',
      'digitalRead() : un argument attendu',
      'millis() ne prend pas d’argument',
      'map() : cinq arguments attendus',
      'random() : un ou deux arguments attendus',
      'abs() : un argument attendu',
      'constrain() : trois arguments attendus',
      'pulseIn() : deux ou trois arguments attendus',
      'bitRead() : arguments invalides',
      'broche analogique hors options',
      'broche numérique hors options',
      'broche non littérale hors options',
      'String() non supporté',
      'fonction inconnue',
      'fonction void sans valeur de retour',
      'nombre d’arguments incorrect',
      'type incompatible',
      'opérateur bit à bit non supporté',
      'opérateur unaire non supporté',
      'accès membre non supporté en expression',
      'symbole non déclaré',
      'appel Serial non supporté',
      'appel EEPROM non supporté en expression',
      'bibliothèque tierce',
      'ab_debounce() : quatre arguments attendus',
      'ab_mapFloat() : cinq arguments attendus',
      'ab_stepperBusy() ne prend pas d’argument',
      'ab_i2cRead() : un argument attendu',
      'ab_spiTransfer() : un argument attendu',
      'ab_irqRead() : un argument attendu',
      'ab_ultrasonic() : quatre arguments attendus',
      'ab_joystick() : cinq arguments attendus',
      'ab_encoder() : trois arguments attendus',
      'helper généré non reconnu',
      'opérateur non traduisible en expression',
      'affectation en expression non traduisible',
    ]) expect(reasons4).toContain(reason)
  })

  it('ino import: variables constants and functions keep exact types', () => {
    const result = parseIno(`const int LIMITE = 10;
int compteur = 0;
float ratio = 1.5;
bool actif = true;
unsigned long depart = 0;
String message = "Pret";
int somme(int a, int b) {
  return a + b;
}
void clignoter() {
  digitalWrite(13, HIGH);
}
void setup() {
  compteur = somme(2, 3);
}
void loop() {
  if (compteur > LIMITE) {
    compteur = 0;
  }
}
`)
    expect(result.error).toBeUndefined()
    const constants = findAll(result.blocks, 'constant')
    expect(constants).toHaveLength(1)
    expect(constants[0]!.fields).toMatchObject({ mode: 'init', name: 'LIMITE', dataType: 'int', value: 10 })
    const variables = findAll(result.blocks, 'variable')
    const byName = new Map(variables.filter(block => block.fields.mode === 'init').map(block => [String(block.fields.name), block]))
    expect(byName.get('compteur')!.fields).toMatchObject({ mode: 'init', dataType: 'int', value: 0 })
    expect(byName.get('ratio')!.fields).toMatchObject({ dataType: 'float', value: 1.5 })
    expect(byName.get('actif')!.fields).toMatchObject({ dataType: 'bool', value: 1 })
    expect(byName.get('depart')!.fields).toMatchObject({ dataType: 'unsigned long', value: 0 })
    const functions = findAll(result.blocks, 'function_def')
    expect(functions.map(block => String(block.fields.name))).toEqual(['somme', 'clignoter'])
    const somme = functions[0]!
    expect(somme.fields.returnType).toBe('int')
    expect(somme.children.filter(child => child.key === 'param').map(child => [child.fields.name, child.fields.dataType]))
      .toEqual([['a', 'int'], ['b', 'int']])
    expect(findOne(somme.children, 'function_return').fields.value).toEqual(
      { kind: 'operation', operator: '+', left: { kind: 'parameter', functionId: somme.id, parameterId: somme.children[0]!.id }, right: { kind: 'parameter', functionId: somme.id, parameterId: somme.children[1]!.id } },
    )
    expect(functions[1]!.fields.returnType).toBe('void')
    const setupAssign = findAll(result.blocks, 'variable')
      .find(block => block.fields.mode === 'assign' && block.fields.name === 'compteur')!
    expect(setupAssign.fields.value).toEqual({
      kind: 'function', functionId: somme.id,
      args: { [`arg_${somme.children[0]!.id}`]: 2, [`arg_${somme.children[1]!.id}`]: 3 },
    })
    const condition = findOne(result.blocks, 'if')
    expect(condition.fields.left).toEqual({ kind: 'reference', symbol: 'variable', mode: 'use', name: 'compteur' })
    expect(condition.fields.operator).toBe('>')
    expect(condition.fields.right).toEqual({ kind: 'reference', symbol: 'constant', mode: 'use', name: 'LIMITE' })
    // `String` n'appartient pas aux 11 types : ligne non traduisible, pas de perte silencieuse.
    expect(result.untranslated.some(entry => entry.reason === 'type non supporté' && entry.source.includes('String'))).toBe(true)
    // Second sketch : tableaux, #define, prototype, autres types et littéraux.
    const result2 = parseIno(`#define SEUIL 100
#define VIDE
#define FACTEUR_F 1.5
#define ACTIF_VRAI true
int doubler(int x);
unsigned int compteurU = 7;
int compteur = 7;
long grand = 100000;
short petit = -5;
unsigned short petitU = 60000;
byte octet = 200;
char lettre = 'Z';
double precis = 3.25;
int valeurs[3] = {10, 20, 30};
int tableauVide[4];
int doubler(int x) {
  return x * 2;
}
float moitie(float v) {
  return v / 2;
}
void utiliser() {
  int d = doubler(21);
  float m = moitie(9.0);
  int v = valeurs[1];
  valeurs[0] = 5;
  valeurs[2] = v + d;
}
void setup() {
  pinMode(13, OUTPUT);
  if (compteur > SEUIL) {
    digitalWrite(13, HIGH);
  }
}
void loop() {
  utiliser();
}
`)
    expect(result2.error).toBeUndefined()
    expect(result2.untranslated).toEqual([])
    const arrays = findAll(result2.blocks, 'array_data')
    expect(arrays.map(block => block.fields.mode)).toEqual(['declare', 'declare', 'set', 'set'])
    expect(arrays[0]!.fields).toMatchObject({ name: 'valeurs', size: 3 })
    expect(arrays[1]!.fields).toMatchObject({ name: 'tableauVide', size: 4 })
    expect(result2.warnings.some(w => w.message.includes('Valeurs initiales du tableau'))).toBe(true)
    const vars2 = findAll(result2.blocks, 'variable')
    const byName2 = new Map(vars2.filter(block => block.fields.mode === 'init').map(block => [String(block.fields.name), block]))
    // La lecture `valeurs[1]` est la valeur du bloc variable `v`, pas un bloc `array_data` à part.
    expect(byName2.get('v')!.fields.value).toMatchObject({ kind: 'builtin', key: 'array_data', args: { mode: 'get', name: 'valeurs', index: 1 } })
    expect(byName2.get('compteurU')!.fields).toMatchObject({ dataType: 'unsigned int', value: 7 })
    expect(byName2.get('grand')!.fields).toMatchObject({ dataType: 'long', value: 100000 })
    expect(byName2.get('petit')!.fields).toMatchObject({ dataType: 'short', value: -5 })
    expect(byName2.get('petitU')!.fields).toMatchObject({ dataType: 'unsigned short', value: 60000 })
    expect(byName2.get('octet')!.fields).toMatchObject({ dataType: 'byte', value: 200 })
    expect(byName2.get('lettre')!.fields).toMatchObject({ dataType: 'char', value: 90 })
    expect(byName2.get('precis')!.fields).toMatchObject({ dataType: 'double', value: 3.25 })
    const fns2 = findAll(result2.blocks, 'function_def')
    expect(fns2.map(block => String(block.fields.name))).toEqual(['doubler', 'moitie', 'utiliser'])
    expect(fns2[0]!.children.filter(child => child.key === 'param')).toHaveLength(1)
    const calls = findAll(result2.blocks, 'function_call')
    expect(calls).toHaveLength(1)
    const setupIf = findOne(result2.blocks, 'if')
    expect(setupIf.fields.right).toEqual({ kind: 'reference', symbol: 'constant', mode: 'use', name: 'SEUIL' })
  })

  it('ino import: untranslatable lines are listed in the import report', () => {
    const result = parseIno(`#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <HX711.h>
#include <EEPROM.h>
LiquidCrystal_I2C lcd(0x27, 20, 4);
HX711 balance;
String messageStatut = "Pret";
const int PIN_STEP = 3;
void setup() {
  pinMode(PIN_STEP, OUTPUT);
  delayMicroseconds(800);
  lcd.setCursor(0, 0);
  lcd.print("Bonjour");
}
void loop() {
  float poids = balance.get_units(3);
  delay(100);
}
`)
    expect(result.error).toBeUndefined()
    const reasons = result.untranslated.map(entry => entry.reason)
    expect(reasons).toContain('bibliothèque tierce')
    expect(reasons).toContain('type non supporté')
    expect(reasons).toContain('delayMicroseconds() non supporté')
    for (const entry of result.untranslated) {
      expect(entry.line).toBeGreaterThan(0)
      expect(entry.source.length).toBeGreaterThan(0)
      expect(entry.reason.length).toBeGreaterThan(0)
    }
    expect(result.untranslated.some(entry => entry.source.includes('HX711 balance'))).toBe(true)
    expect(result.untranslated.some(entry => entry.source.includes('delayMicroseconds(800)'))).toBe(true)
    expect(result.untranslated.some(entry => entry.source.includes('balance.get_units'))).toBe(true)
    expect(result.warnings.some(w => w.message.includes('HX711.h'))).toBe(true)
    // Les parties traduisibles sont reconstruites malgré les lignes rejetées.
    expect(findOne(result.blocks, 'constant').fields).toMatchObject({ name: 'PIN_STEP', value: 3 })
    expect(findOne(result.blocks, 'pin_mode').fields.pin).toEqual(
      { kind: 'reference', symbol: 'constant', mode: 'use', name: 'PIN_STEP' },
    )
    expect(findOne(result.blocks, 'delay').fields).toMatchObject({ ms: 100 })
    const lcdBlocks = findAll(result.blocks, 'lcd_i2c')
    expect(lcdBlocks.map(block => block.fields.mode)).toEqual(['cursor', 'print'])
    expect(lcdBlocks[0]!.fields).toMatchObject({ column: 0, row: 0, address: 39, columns: 20 })
    // Second sketch : autres formes non traduisibles, chacune avec sa raison.
    const result2 = parseIno(`#define MAX(a, b) ((a) > (b) ? (a) : (b))
#define NOM "chaine"
#ifdef FOO
int garde = 1;
#endif
volatile int delta = 0;
int a = 5;
int b = 3;
void bip(int frequence = 440) {
  tone(6, frequence);
}
void setup() {}
void loop() {
  int t = (a > b) ? 1 : 0;
  fooBar();
  int inconnu = x + 1;
  int a = 2;
  int* pointeur;
  return;
  Serial.write(65);
  Wire.requestFrom(72, 2);
  EEPROM.read(0);
  analogRead(A0);
  map(1, 2, 3, 4, 5);
  ab_debounce(2, true, 50, 1);
  int somme = sizeof(int);
  a = 10;
  const int LIMITE = 4;
  LIMITE = 5;
  break;
  for (int i = 0; i <= a; i++) {
    delay(10);
  }
}
void vide() {
  return;
  return 5;
}
`)
    expect(result2.error).toBeUndefined()
    const reasons2 = result2.untranslated.map(entry => entry.reason)
    for (const reason of [
      'macro fonction non supportée',
      'macro chaîne non supportée',
      'directive préprocesseur non supportée',
      'volatile non supporté',
      'paramètre par défaut non supporté',
      'opérateur ternaire non traduisible',
      'fonction inconnue',
      'symbole non déclaré',
      'symbole déjà déclaré',
      'instruction non traduisible',
      'return hors d’une fonction',
      'return sans valeur non traduisible',
      'appel Serial non supporté',
      'appel Wire non supporté',
      'valeur ignorée',
      'ab_debounce() sans effet en instruction',
      'constante non modifiable',
      'contrôle de boucle hors d’une boucle',
      'borne de boucle for non littérale',
      'type incompatible',
    ]) expect(reasons2).toContain(reason)
    for (const entry of result2.untranslated) {
      expect(entry.line).toBeGreaterThan(0)
      expect(entry.source.length).toBeGreaterThan(0)
    }
    expect(findAll(result2.blocks, 'variable').filter(block => String(block.fields.name) === 'a' && block.fields.mode === 'init')).toHaveLength(1)
    // Troisième sketch : erreurs d'instructions et de structures (raisons exactes).
    const result3 = parseIno(`#define M 10 + 5
#define HEXA 0x10
#foobar
#include "Local.h"
int a = 5;
const int LIMITE2 = 3;
int tableau[3] = {1, 2, 3};
Servo s2;
Servo servoBlock_x1;
LiquidCrystal_I2C lcd2(0x27, 16, 2);
LedControl lc = LedControl(12, 11, 10, 1);
void dup() {}
void dup() {}
void avecDoublon(int p, int p) {}
void avecCharNonSigne(unsigned char c) {}
void setup(int x) {}
void f(int p) {
  p = 2;
}
void setup() {
  pinMode(13);
  pinMode(13, 5);
  digitalWrite(13);
  digitalWrite(13, 5);
  analogWrite(9);
  analogWrite(9, "x");
  delay();
  delay("x");
  tone(6);
  tone(6, 440, 200, 300);
  noTone(6, 7);
  ab_stepperBegin(4);
  ab_stepperSetSpeed(1, 2);
  ab_lcdBegin(39);
  ab_lcdPrint(1, 2);
  ab_lcdCursor(1);
  ab_lcdCommand(2);
  ab_lcdCommand(1, 2);
  ab_lcdBacklight(1, 2);
  ab_wsBegin(1, 2);
  ab_wsPixel(1, 2, 3);
  ab_spiMode(1, 2);
  ab_irqAttach(2);
  ab_irqDetach(2, 3);
  ab_shiftWrite(1, 2, 3);
  ab_stateChange(1, 2);
  ab_encoderReset(1, 2);
  ab_stepperBusy();
  ab_spiTransfer(1);
  ab_inconnu(1);
  Serial.begin(9600, 2);
  Serial.println(1, 2);
  Serial.available();
  EEPROM.write(0);
  EEPROM.update(0);
  EEPROM.put(0);
  EEPROM.inconnu(0);
  EEPROM.read(0, 1);
  Wire.write(5);
  Wire.endTransmission();
  Wire.begin(1);
  s2.write(90);
  s2.inconnu();
  lcd2.inconnu();
  lc.setRow(0, 0, 5);
  inconnu.methode();
  a.b();
  tableau[0] += 1;
  tableau2[0] = 1;
  inconnu++;
  LIMITE2++;
  tableau[0]++;
  x = 1;
  a <<= 1;
}
void loop() {
  for (; a < 3; a++) {
    delay(1);
  }
  for (int i3 = 0;; i3++) {
    delay(1);
  }
  for (int i4 = 0; i4 < 3; i4 += 0) {
    delay(1);
  }
  for (int i5 = 0; i5 < 3; i5 = i5 + 1) {
    delay(1);
  }
  for (delay(1); a < 3; a++) {
    delay(1);
  }
  while ("x") {
    delay(1);
  }
  switch (a) {
    case "x":
      delay(1);
      break;
  }
  switch (a) {
  }
  int y3 = 5, y4 = 6;
}
`)
    expect(result3.error).toBeUndefined()
    const reasons3 = result3.untranslated.map(entry => entry.reason)
    for (const reason of [
      'macro non traduisible',
      'directive préprocesseur non supportée',
      'fonction déjà déclarée',
      'paramètre dupliqué',
      'type de paramètre non supporté',
      'setup() ne prend pas de paramètre',
      'paramètre non modifiable',
      'pinMode() : deux arguments attendus',
      'mode pinMode non supporté',
      'digitalWrite() : deux arguments attendus',
      'état digitalWrite non supporté',
      'analogWrite() : deux arguments attendus',
      'delay() : un argument attendu',
      'tone() : deux ou trois arguments attendus',
      'noTone() : un argument attendu',
      'ab_stepperBegin() : deux arguments attendus',
      'ab_stepperSetSpeed() : un argument attendu',
      'ab_lcdBegin() : deux arguments attendus',
      'ab_lcdPrint() : un argument attendu',
      'ab_lcdCursor() : deux arguments attendus',
      'ab_lcdCommand() non supporté',
      'ab_lcdBacklight() : un argument attendu',
      'ab_wsBegin() : un argument attendu',
      'ab_wsPixel() : quatre arguments attendus',
      'ab_spiMode() : un argument attendu',
      'ab_irqAttach() : deux arguments attendus',
      'ab_irqDetach() : un argument attendu',
      'ab_shiftWrite() : quatre arguments attendus',
      'ab_stateChange() : un argument attendu',
      'ab_encoderReset() : un argument attendu',
      'ab_stepperBusy() sans effet en instruction',
      'ab_spiTransfer() sans effet en instruction',
      'helper généré non reconnu',
      'appel Serial non supporté',
      'appel EEPROM : deux arguments attendus',
      'appel EEPROM non supporté',
      'valeur ignorée',
      'Wire.write sans beginTransmission',
      'Wire.endTransmission sans beginTransmission',
      'appel Wire non supporté',
      'servo sans attach() préalable',
      'appel Servo non supporté',
      'appel LCD non supporté',
      'appel LedControl non supporté',
      'bibliothèque tierce',
      'affectation composée sur tableau non supportée',
      'symbole non déclaré',
      'constante non modifiable',
      'incrément non supporté',
      'affectation composée non supportée',
      'boucle for sans compteur',
      'condition de boucle for non canonique',
      'pas de boucle for nul',
      'mise à jour de boucle for non canonique',
      'initialisation de boucle for non supportée',
      'valeur non littérale',
    ]) expect(reasons3).toContain(reason)
    expect(result3.warnings.some(w => w.message.includes('Local.h'))).toBe(true)
  })

  it('ino import: generated ab_ helpers and prefixes are stripped', () => {
    const result = parseIno(`#include <Arduino.h>
float ab_mapFloat(float x, float inMin, float inMax, float outMin, float outMax) {
  if (inMin == inMax) return outMin;
  return (x - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
}
bool ab_debounce(uint8_t pin, bool highActive, unsigned long interval, uint8_t mode) {
  return false;
}
int ab_var_compteur = 0;
void setup() {
  ab_var_compteur = 3;
}
void loop() {
  float v = ab_mapFloat(ab_var_compteur, 0, 10, 0, 255);
  ab_var_compteur = ab_var_compteur + 1;
  ab_stepperTick();
}
`)
    expect(result.error).toBeUndefined()
    expect(result.untranslated).toEqual([])
    expect(findAll(result.blocks, 'function_def')).toEqual([])
    expect(result.info.some(entry => entry.includes('ab_mapFloat'))).toBe(true)
    expect(result.info.some(entry => entry.includes('ab_debounce'))).toBe(true)
    expect(result.info.some(entry => entry.includes('ab_stepperTick'))).toBe(true)
    const variables = findAll(result.blocks, 'variable')
    expect(variables.map(block => String(block.fields.name))).toContain('compteur')
    expect(variables.some(block => String(block.fields.name).startsWith('ab_'))).toBe(false)
    const v = variables.find(block => block.fields.name === 'v')!
    expect(v.fields.dataType).toBe('float')
    expect(v.fields.value).toEqual({
      kind: 'builtin', key: 'op_map',
      args: { mode: 'float', value: { kind: 'reference', symbol: 'variable', mode: 'use', name: 'compteur' }, inMin: 0, inMax: 10, outMin: 0, outMax: 255 },
    })
    const assigns = variables.filter(block => block.fields.mode === 'assign')
    expect(assigns.map(block => block.fields.value)).toContainEqual(
      { kind: 'operation', operator: '+', left: { kind: 'reference', symbol: 'variable', mode: 'use', name: 'compteur' }, right: 1 },
    )
    // Second sketch : autres helpers générés, motif matrice, boucle for générée.
    const result2 = parseIno(`#include <Arduino.h>
#include <Servo.h>
#include <LedControl.h>
struct ab_state {
  int courant;
};
static int ab_stateCurrent = 0;
static int ab_statePrevious = 0;
static bool ab_stateChanged = false;
static int ab_stepPin = 4;
static int ab_dirPin = 5;
const byte matrix_Coeur_0[8] = {102, 255, 255, 255, 126, 60, 24, 0};
Servo servoPin6;
LedControl lc = LedControl(12, 11, 10, 1);
ISR(TIMER1_COMPA_vect) {
  ab_stateCurrent = 1;
}
void setup() {
  ab_stepperBegin(4, 5);
  ab_stepperSetSpeed(300);
  ab_lcdBegin(39, 16);
  ab_lcdPrint("Bonjour");
  ab_lcdCursor(2, 1);
  ab_lcdCommand(1);
  ab_lcdBacklight(1);
  ab_lcdBacklight(0);
  ab_wsBegin(8);
  ab_wsPixel(0, 255, 0, 0);
  ab_wsShow();
  ab_wsClear();
  ab_wsRainbow();
  ab_spiBegin();
  ab_spiMode(0);
  ab_spiEnd();
  ab_irqAttach(2, 1);
  ab_irqDetach(2);
  ab_shiftWrite(2, 3, 4, 255);
  ab_stateChange(1);
  ab_encoderReset(2);
  servoPin6.write(45);
  lc.setIntensity(0, 8);
  for (int row = 0; row < 8; row++) {
    lc.setRow(0, row, matrix_Coeur_0[row]);
  }
  {
    const long ab_step_1 = 2;
    if (ab_step_1 != 0) {
      for (int i = 0; i < 6; i++) {
        digitalWrite(13, HIGH);
      }
    }
  }
  ab_lcdScrollTick();
}
void loop() {
  ab_stepperTick();
}
`)
    expect(result2.error).toBeUndefined()
    expect(result2.untranslated).toEqual([])
    expect(findAll(result2.blocks, 'function_def')).toEqual([])
    expect(findAll(result2.blocks, 'variable').map(block => String(block.fields.name))).not.toContain('ab_stateCurrent')
    expect(result2.info.some(entry => entry.includes('ab_stateCurrent'))).toBe(true)
    expect(result2.info.some(entry => entry.includes('matrix_Coeur_0'))).toBe(true)
    const steppers = findAll(result2.blocks, 'stepper_motor')
    expect(steppers.map(block => block.fields.mode)).toEqual(['setup', 'speed'])
    const lcds = findAll(result2.blocks, 'lcd_i2c')
    expect(lcds.map(block => block.fields.mode)).toEqual(['begin', 'print', 'cursor', 'clear', 'backlight', 'backlight'])
    expect(lcds[4]!.fields.state).toBe('on')
    expect(lcds[5]!.fields.state).toBe('off')
    const neos = findAll(result2.blocks, 'neopixel_strip')
    expect(neos.map(block => block.fields.mode)).toEqual(['begin', 'pixel', 'show', 'clear', 'rainbow'])
    const spis = findAll(result2.blocks, 'spi_bus')
    expect(spis.map(block => block.fields.mode)).toEqual(['begin', 'configure', 'end'])
    const irqs = findAll(result2.blocks, 'external_interrupt')
    expect(irqs.map(block => block.fields.mode)).toEqual(['attach', 'detach'])
    expect(irqs[0]!.fields.edge).toBe('CHANGE')
    expect(findAll(result2.blocks, 'shift_register')).toHaveLength(1)
    expect(findAll(result2.blocks, 'state_transition')).toHaveLength(1)
    expect(findAll(result2.blocks, 'rotary_encoder')).toHaveLength(1)
    expect(findOne(result2.blocks, 'servo_write').fields).toMatchObject({ pin: 6, angle: 45 })
    const matrix = findOne(result2.blocks, 'matrix_draw')
    expect(matrix.fields).toMatchObject({ pattern: 'Coeur', brightness: 8 })
    const genFor = findAll(result2.blocks, 'for_loop')
    expect(genFor).toHaveLength(1)
    expect(genFor[0]!.fields).toMatchObject({ mode: 'personnalise', start: 0, end: 6, step: 2 })
    // Troisième sketch : servo dynamique, autres globales générées, pas négatif.
    const result3 = parseIno(`struct ab_config {
  int x;
};
static bool ab_irqCounts[4] = {0, 0, 0, 0};
static long ab_stepperPosition = 0;
Servo servoBlock_x1;
ISR(TIMER0_OVF_vect) {}
void setup() {
  servoBlock_x1.attach(9);
  servoBlock_x1.write(120);
  ab_irqAttach(2, 0);
  ab_irqAttach(3, 2);
  ab_irqAttach(2, 3);
  ab_lcdBacklight(5);
  ab_stateChange(2);
  ab_encoderReset(3);
  {
    const long ab_step_2 = -abs((long)(3));
    if (ab_step_2 != 0) {
      for (int i = 6; i > 0; i--) {
        delay(1);
      }
    }
  }
  {
    const long ab_step_3 = (long)(2);
    if (ab_step_3 != 0) {
      for (int i = 0; i < 4; i++) {
        delay(1);
      }
    }
  }
}
void loop() {}
`)
    expect(result3.error).toBeUndefined()
    expect(result3.untranslated).toEqual([])
    expect(findAll(result3.blocks, 'function_def')).toEqual([])
    expect(result3.info.some(entry => entry.includes('ab_irqCounts'))).toBe(true)
    expect(result3.info.some(entry => entry.includes('ab_config'))).toBe(true)
    expect(findOne(result3.blocks, 'servo_write').fields).toMatchObject({ pin: 9, angle: 120 })
    const irqs3 = findAll(result3.blocks, 'external_interrupt')
    expect(irqs3.map(block => block.fields.edge)).toEqual(['LOW', 'FALLING', 'RISING'])
    expect(findOne(result3.blocks, 'lcd_i2c').fields).toMatchObject({ mode: 'backlight', state: 'on' })
    expect(findOne(result3.blocks, 'state_transition').fields).toMatchObject({ mode: 'set', state: 2 })
    expect(findOne(result3.blocks, 'rotary_encoder').fields).toMatchObject({ mode: 'reset', pinA: 3 })
    const fors3 = findAll(result3.blocks, 'for_loop')
    expect(fors3).toHaveLength(2)
    expect(fors3.map(block => [block.fields.mode, block.fields.start, block.fields.end, block.fields.step])).toEqual([
      // `-abs((long)(3))` est la forme générée du mode décroissant : la
      // reconstruction doit rendre ce mode, pas un personnalisé à pas positif.
      ['decroissant', 6, 0, 3],
      ['personnalise', 0, 4, 2],
    ])
    // Quatrième sketch : le modèle embarqué (SPEC-67) est ignoré proprement à la réimportation.
    const result4 = parseIno(`#include <Arduino.h>
const char ABS_MODEL[] __attribute__((used, section(".abs_model"))) = "ABS1\\001\\004\\000\\000\\000{}";
volatile unsigned char ab_modelSink;
void setup() {
  ab_modelSink = (char)((uintptr_t)ABS_MODEL & 0xFF);
  pinMode(13, OUTPUT);
}
void loop() {
  digitalWrite(13, HIGH);
}
`)
    expect(result4.error).toBeUndefined()
    expect(result4.untranslated).toEqual([])
    expect(result4.info.some(entry => entry.includes('ABS_MODEL'))).toBe(true)
    expect(result4.info.some(entry => entry.includes('ab_modelSink'))).toBe(true)
    expect(findOne(result4.blocks, 'pin_mode').fields).toMatchObject({ pin: 13, mode: 'OUTPUT' })
    expect(findOne(result4.blocks, 'digital_write').fields).toMatchObject({ pin: 13, state: 'HIGH' })
  })

  it('ino import: for while and if else chains rebuild nested blocks', () => {
    const result = parseIno(`void setup() {}
void loop() {
  for (int i = 0; i < 3; i++) {
    digitalWrite(13, HIGH);
    analogWrite(9, i);
  }
  int n = 0;
  while (n < 5) {
    n = n + 1;
    if (n == 2) {
      break;
    }
  }
  if (n > 10) {
    delay(100);
  } else if (n > 5) {
    delay(200);
  } else {
    delay(300);
  }
}
`)
    expect(result.error).toBeUndefined()
    expect(result.untranslated).toEqual([])
    const loop = findOne(result.blocks, 'loop')
    const forLoop = findOne(result.blocks, 'for_loop')
    expect(forLoop.fields).toMatchObject({ start: 0, end: 3, step: 1, mode: 'croissant' })
    expect(forLoop.children.map(child => child.key)).toEqual(['digital_write', 'analog_write'])
    expect(findOne(forLoop.children, 'analog_write').fields.val).toEqual(
      { kind: 'builtin', key: 'for_counter', args: { loopId: forLoop.id } },
    )
    const whileLoop = findOne(result.blocks, 'while_loop')
    expect(whileLoop.fields.mode).toBe('while')
    expect(whileLoop.fields.condition).toEqual({
      kind: 'builtin', key: 'op_compare',
      args: { left: { kind: 'reference', symbol: 'variable', mode: 'use', name: 'n' }, operator: '<', right: 5 },
    })
    expect(findOne(whileLoop.children, 'loop_control').fields).toMatchObject({ mode: 'break' })
    // Chaîne conditionnelle contiguë if → else_if → else, sans bloc intercalé.
    const chain = loop.children.slice(-3)
    expect(chain.map(block => block.key)).toEqual(['if', 'else_if', 'else'])
    expect(chain[0]!.fields).toMatchObject({ operator: '>' })
    expect(chain[1]!.fields).toMatchObject({ operator: '>' })
    expect(findAll(result.blocks, 'delay').map(block => block.fields.ms)).toEqual([100, 200, 300])
    // Second sketch : switch, do-while, variantes de for et conditions spéciales.
    const result2 = parseIno(`int n = 0;
int mode = 2;
bool actif = true;
unsigned long depart = 0;
void setup() {
  switch (mode) {
    case 1:
      digitalWrite(13, HIGH);
      break;
    case 2:
      digitalWrite(13, LOW);
      break;
    default:
      delay(100);
      break;
  }
}
void loop() {
  for (int i = 0; i <= 2; i++) {
    delay(10);
  }
  for (int j = 5; j > 0; j--) {
    delay(20);
  }
  for (int k = 0; k < 10; k += 2) {
    delay(30);
  }
  for (n = 0; n < 3; n++) {
    delay(40);
  }
  do {
    n = n + 1;
  } while (n < 3);
  int m = 0;
  while (actif) {
    m = m + 1;
    if (m > 2) {
      continue;
    }
    delay(50);
  }
  {
    int local = 7;
    delay(local);
  }
  if (actif) {
    delay(60);
  }
  if (n) {
    delay(70);
  }
  if (millis() - depart > 1000) {
    delay(80);
  }
  if (digitalRead(2) == LOW) {
    delay(90);
  }
  if (digitalRead(2) != HIGH) {
    delay(95);
  }
  if (Serial.available() > 0) {
    delay(99);
  }
}
`)
    expect(result2.error).toBeUndefined()
    expect(result2.untranslated).toEqual([])
    expect(result2.warnings.some(w => w.message.includes('do … while'))).toBe(true)
    const switchBlock = findOne(result2.blocks, 'switch_control')
    expect(switchBlock.fields.value).toEqual({ kind: 'reference', symbol: 'variable', mode: 'use', name: 'mode' })
    const branches = findAll(result2.blocks, 'switch_branch')
    expect(branches.map(block => [block.fields.mode, block.fields.value])).toEqual([['case', 1], ['case', 2], ['default', 0]])
    const fors = findAll(result2.blocks, 'for_loop')
    expect(fors.map(block => [block.fields.mode, block.fields.start, block.fields.end, block.fields.step])).toEqual([
      ['croissant', 0, 3, 1],
      ['decroissant', 5, 0, 1],
      ['personnalise', 0, 10, 2],
      ['croissant', 0, 3, 1],
    ])
    const whiles = findAll(result2.blocks, 'while_loop')
    expect(whiles.map(block => block.fields.mode)).toEqual(['do_while', 'while'])
    expect(findOne(whiles[1]!.children, 'loop_control').fields).toMatchObject({ mode: 'continue' })
    const ifs = findAll(result2.blocks, 'if')
    expect(ifs).toHaveLength(7)
    expect(ifs[0]!.fields).toMatchObject({ operator: '>' })
    expect(ifs[1]!.fields).toMatchObject({ operator: '==' })
    expect(ifs[2]!.fields).toMatchObject({ operator: '!=' })
    expect(ifs[3]!.fields.left).toMatchObject({ kind: 'builtin', key: 'time_millis', args: { mode: 'elapsed' } })
    expect(ifs[4]!.fields.left).toMatchObject({ kind: 'builtin', key: 'digital_read', args: { mode: 'inverse' } })
    expect(ifs[5]!.fields.left).toMatchObject({ kind: 'builtin', key: 'digital_read', args: { mode: 'inverse' } })
    expect(ifs[6]!.fields.left).toMatchObject({ kind: 'builtin', key: 'serial_read', args: { mode: 'available' } })
    // Troisième sketch : cas limites du parseur (échappements, déclarations sans init, instructions vides).
    const result3 = parseIno(`int a = 5;
char apostrophe = '\\'';
char saut = '\\n';
char codeA = '\\x41';
void setup() {
  Serial.begin(9600);
  Serial.print("a\\tb\\nc\\rd\\0e\\x41f\\'g\\"h\\\\i");
  ;
  int sansInit;
  delay(sansInit);
  do {
    delay(1);
  } while (false);
  int y3 = 5, y4 = 6;
}
void loop() {
}
`)
    expect(result3.error).toBeUndefined()
    const vars3 = findAll(result3.blocks, 'variable')
    const byName3 = new Map(vars3.filter(block => block.fields.mode === 'init').map(block => [String(block.fields.name), block]))
    expect(byName3.get('apostrophe')!.fields).toMatchObject({ dataType: 'char', value: 39 })
    expect(byName3.get('saut')!.fields).toMatchObject({ dataType: 'char', value: 10 })
    expect(byName3.get('codeA')!.fields).toMatchObject({ dataType: 'char', value: 65 })
    expect(byName3.get('sansInit')!.fields).toMatchObject({ dataType: 'int', value: 0 })
    expect(findOne(result3.blocks, 'serial_print').fields.msg).toBe('a\tb\nc\rd\0eAf\'g"h\\i')
    expect(findAll(result3.blocks, 'while_loop').map(block => block.fields.mode)).toEqual(['do_while'])
    expect(result3.untranslated.map(entry => entry.reason)).toContain('« ; » attendu, « , » trouvé')
  })

  it('ino import: type mismatches are rejected without silent loss', () => {
    const result = parseIno(`int compteur = 3;
float ratio = compteur;
int entier = 2.5;
bool actif = compteur;
void setup() {}
void loop() {}
`)
    expect(result.error).toBeUndefined()
    expect(findAll(result.blocks, 'variable').map(block => String(block.fields.name))).toEqual(['compteur'])
    expect(result.untranslated).toHaveLength(3)
    expect(result.untranslated.every(entry => entry.reason === 'type incompatible')).toBe(true)
    expect(result.untranslated.map(entry => entry.line)).toEqual([2, 3, 4])
  })

  it('ino import: files larger than 2 MB are rejected', () => {
    const oversized = `void setup() {}\nvoid loop() {}\n// ${'x'.repeat(2 * 1024 * 1024)}\n`
    expect(oversized.length).toBeGreaterThan(2 * 1024 * 1024)
    const result = parseIno(oversized)
    expect(result.error).toMatch('2 Mo')
    expect(result.blocks).toEqual([])
    expect(parseIno('void setup() {}\nvoid loop() {}\n').error).toBeUndefined()
    expect(parseIno('').error).toMatch('setup() et loop()')
  })

  // Régressions de la revue Codex de la PR #104 : corruptions silencieuses à l'import.
  it('ino import: literal define macros materialize as initialized constants', () => {
    const result = parseIno(`#define LED 13
void setup() {
  pinMode(LED, OUTPUT);
}
void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  digitalWrite(LED, LOW);
  delay(500);
}
`)
    expect(result.error).toBeUndefined()
    expect(result.untranslated).toEqual([])
    const constant = findOne(result.blocks, 'constant')
    expect(constant.fields).toMatchObject({ mode: 'init', name: 'LED', dataType: 'int', value: 13 })
    const regenerated = generateArduinoCode(result.blocks)
    expect(regenerated).toContain('const int ab_const_LED = 13;')
    expect(regenerated).toContain('pinMode(ab_const_LED, OUTPUT);')
    expect(regenerated).not.toContain('ab_const_LED = 0')
  })

  it('ino import: descending for loops keep their step direction', () => {
    const result = parseIno(`void setup() {}
void loop() {
  for (int i = 10; i > 0; i -= 2) {
    digitalWrite(13, HIGH);
    delay(100);
  }
}
`)
    expect(result.error).toBeUndefined()
    expect(result.untranslated).toEqual([])
    const loop = findOne(result.blocks, 'for_loop')
    expect(loop.fields).toMatchObject({ mode: 'decroissant', start: 10, end: 0, step: 2 })
    const regenerated = generateArduinoCode(result.blocks)
    expect(regenerated).toContain('-abs((long)(2))')
    expect(regenerated).toMatch(/> \(0\)/)
    // Forme générée d'une boucle personnalisée à pas négatif : le signe est préservé.
    const generated = parseIno(`void setup() {}
void loop() {
  {
    const long ab_step_1 = (long)(-2);
    if (ab_step_1 != 0) {
      for (int i = 10; (ab_step_1 > 0 ? i < (0) : i > (0)); i += ab_step_1) {
        delay(100);
      }
    }
  }
}
`)
    expect(generated.error).toBeUndefined()
    expect(generated.untranslated).toEqual([])
    expect(findOne(generated.blocks, 'for_loop').fields).toMatchObject({ mode: 'personnalise', start: 10, end: 0, step: -2 })
    expect(generateArduinoCode(generated.blocks)).toContain('(long)(-2)')
  })

  it('ino import: custom matrix grids are reconstructed from generated byte arrays', () => {
    const rows = ['B11111111', 'B10000001', 'B10111101', 'B10100101', 'B10100101', 'B10111101', 'B10000001', 'B11111111']
    const result = parseIno(`#include <LedControl.h>
LedControl lc = LedControl(12, 11, 10, 1);
const byte matrix_MonMotif_1[8] = {
${rows.map(row => `  ${row}`).join(',\n')}
};
void setup() {
  lc.setIntensity(0, 8);
  for (int row = 0; row < 8; row++) {
    lc.setRow(0, row, matrix_MonMotif_1[row]);
  }
}
void loop() {}
`)
    expect(result.error).toBeUndefined()
    expect(result.untranslated).toEqual([])
    expect(findAll(result.blocks, 'matrix_draw')).toEqual([])
    const custom = findOne(result.blocks, 'matrix_custom')
    expect(custom.fields.name).toBe('MonMotif')
    const expectedGrid = rows.flatMap(row => row.slice(1).split('').map(bit => Number(bit)))
    expect(custom.fields.grid).toEqual(expectedGrid)
    const regenerated = generateArduinoCode(result.blocks)
    for (const row of rows) expect(regenerated).toContain(row)
    expect(regenerated).not.toContain('B00000000')
  })

  it('ino import: function parameters restore shadowed globals', () => {
    const result = parseIno(`int x = 1;
int f(int x) {
  return x;
}
void setup() {}
void loop() {
  delay(x);
}
`)
    expect(result.error).toBeUndefined()
    expect(result.untranslated).toEqual([])
    const delayBlock = findOne(result.blocks, 'delay')
    expect(delayBlock.fields.ms).toEqual({ kind: 'reference', symbol: 'variable', mode: 'use', name: 'x' })
    expect(generateArduinoCode(result.blocks)).toContain('ab_var_x')
  })

  it('ino import: switch fall-through is preserved by duplicating branch bodies', () => {
    const result = parseIno(`int mode = 0;
void setup() {
  switch (mode) {
    case 0:
      digitalWrite(13, HIGH);
    case 1:
      digitalWrite(13, LOW);
      break;
    default:
      delay(100);
      break;
  }
}
void loop() {}
`)
    expect(result.error).toBeUndefined()
    expect(result.untranslated).toEqual([])
    const branches = findAll(result.blocks, 'switch_branch')
    expect(branches.map(block => [block.fields.mode, block.fields.value])).toEqual([['case', 0], ['case', 1], ['default', 0]])
    const writesOf = (branch: Block) => branch.children
      .filter(child => child.key === 'digital_write')
      .map(child => String(child.fields.state))
    expect(writesOf(branches[0]!)).toEqual(['HIGH', 'LOW'])
    expect(writesOf(branches[1]!)).toEqual(['LOW'])
    const regenerated = generateArduinoCode(result.blocks)
    const caseZero = regenerated.slice(regenerated.indexOf('case 0:'), regenerated.indexOf('case 1:'))
    expect(caseZero).toContain('digitalWrite(13, HIGH);')
    expect(caseZero).toContain('digitalWrite(13, LOW);')
    // Étiquettes groupées : le corps partagé est présent dans chaque branche.
    const grouped = parseIno(`int mode = 0;
void setup() {
  switch (mode) {
    case 0:
    case 1:
      delay(50);
      break;
    default:
      delay(100);
      break;
  }
}
void loop() {}
`)
    expect(grouped.error).toBeUndefined()
    expect(grouped.untranslated).toEqual([])
    const groupedBranches = findAll(grouped.blocks, 'switch_branch')
    expect(groupedBranches.map(branch => branch.children.map(child => child.key))).toEqual([
      ['delay'], ['delay'], ['delay'],
    ])
    // Un break conditionnel n'est pas traduisible : il est signalé, pas perdu silencieusement.
    const conditional = parseIno(`int mode = 0;
void setup() {
  switch (mode) {
    case 0:
      if (mode == 0) {
        break;
      }
      delay(50);
      break;
    default:
      delay(100);
      break;
  }
}
void loop() {}
`)
    expect(conditional.error).toBeUndefined()
    expect(conditional.untranslated.some(entry => entry.reason.includes('break conditionnel'))).toBe(true)
  })

  it('ino import: braced switch branch bodies round-trip through export and reimport', () => {
    // Le générateur émet `case n: { ... break; }` : réimporter un sketch
    // exporté par le Studio ne doit pas rejeter le switch (revue Codex PR #105).
    const first = parseIno(`int mode = 0;
void setup() {
  switch (mode) {
    case 0:
      delay(100);
      break;
    case 1:
      delay(200);
      break;
    default:
      delay(300);
      break;
  }
}
void loop() {}
`)
    expect(first.error).toBeUndefined()
    expect(first.untranslated).toEqual([])
    const sketch = generateArduinoCode(first.blocks)
    expect(sketch).toContain('case 0: {')
    const second = parseIno(sketch)
    expect(second.error).toBeUndefined()
    expect(second.untranslated).toEqual([])
    const secondBranches = findAll(second.blocks, 'switch_branch')
    expect(secondBranches.map(block => [block.fields.mode, block.fields.value])).toEqual([['case', 0], ['case', 1], ['default', 0]])
    expect(secondBranches.map(branch => branch.children.map(child => child.key))).toEqual([
      ['delay'], ['delay'], ['delay'],
    ])
    const regenerated = generateArduinoCode(second.blocks)
    for (const fragment of ['case 0: {', 'delay(100);', 'case 1: {', 'delay(200);', 'default: {', 'delay(300);']) {
      expect(regenerated).toContain(fragment)
    }
    // Corps de branche entre accolades écrits à la main : le `break`
    // inconditionnel dans les accolades termine la branche (pas de
    // fall-through), et son absence enchaîne sur la branche suivante.
    const braced = parseIno(`int mode = 0;
void setup() {
  switch (mode) {
    case 0: {
      delay(100);
    }
    case 1: {
      delay(200);
      break;
    }
    default: {
      delay(300);
      break;
    }
  }
}
void loop() {}
`)
    expect(braced.error).toBeUndefined()
    expect(braced.untranslated).toEqual([])
    const bracedBranches = findAll(braced.blocks, 'switch_branch')
    const delaysOf = (branch: Block) => branch.children
      .filter(child => child.key === 'delay')
      .map(child => Number(child.fields.ms))
    expect(delaysOf(bracedBranches[0]!)).toEqual([100, 200])
    expect(delaysOf(bracedBranches[1]!)).toEqual([200])
    expect(delaysOf(bracedBranches[2]!)).toEqual([300])
    // Un `break` conditionnel reste non traduisible, même entre accolades.
    const conditional = parseIno(`int mode = 0;
void setup() {
  switch (mode) {
    case 0: {
      if (mode == 0) {
        break;
      }
      delay(50);
      break;
    }
    default: {
      delay(100);
      break;
    }
  }
}
void loop() {}
`)
    expect(conditional.error).toBeUndefined()
    expect(conditional.untranslated.some(entry => entry.reason.includes('break conditionnel'))).toBe(true)
  })
})

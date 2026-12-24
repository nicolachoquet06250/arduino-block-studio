import type { BlockKey } from '../types/blocks'
import { blockDefinitions } from './blocks'
import { matrixPatterns } from './matrixPatterns'
import { connectorPins, wiringCatalog, type WiringSignalKind, type WiringType } from './wiringCatalog'

// SPEC-16, 52, 53, 64 et 66. Les appels décrivent le sous-ensemble de
// l'importateur .ino. Les références génériques n'ont pas de modèle imposé.
interface Peripheral {
  reference: string
  blocs: BlockKey[]
  usage: string
  simulation: string
}

const wired: Record<WiringType, Peripheral> = {
  led: {
    reference: 'LED générique + résistance série 220 Ω',
    blocs: ['pin_mode', 'digital_write', 'analog_write'],
    usage: 'SIG vers anode via résistance, cathode à GND. OUTPUT, digitalWrite(pin,HIGH/LOW) ou analogWrite(pin,0..255) sur PWM.',
    simulation: 'LED intégrée D13 numérique. LED externe D9 numérique ou PWM (0 éteinte, 255 maximum). Autres sorties non affichées.',
  },
  button: {
    reference: 'Poussoir générique entre SIG et GND',
    blocs: ['pin_mode', 'digital_read', 'button_debounce'],
    usage: 'INPUT_PULLUP, digitalRead(pin)==LOW si appuyé. ab_debounce(pin,0,intervalleMs,mode) pour actif bas, 40 ms par défaut, modes 0 état, 1 appui, 2 relâchement.',
    simulation: 'D2 et D3 basculables, initialement LOW. Le simulateur fournit le niveau brut, sans résistance simulée.',
  },
  potentiometer: {
    reference: 'Potentiomètre générique en diviseur de tension',
    blocs: ['analog_read'],
    usage: 'Extrémités 5V et GND, curseur OUT vers entrée analogique. analogRead(A0) donne 0..1023, adapter la broche.',
    simulation: 'Curseur A0 initial 512. Les autres entrées analogiques renvoient 0.',
  },
  servo: {
    reference: 'Servomoteur positionnel générique',
    blocs: ['servo_write'],
    usage: 'Servo.h, déclarer Servo moteur; puis moteur.attach(pin) dans setup avant moteur.write(angle), 0..180°. Timer1 perturbe PWM D9/D10. Alimentation adaptée et masse commune.',
    simulation: 'Un seul angle affiché sous Pin 6, mis à jour par tout bloc servo_write indépendamment de la broche.',
  },
  buzzer: {
    reference: 'Buzzer générique piloté par fréquence',
    blocs: ['buzzer'],
    usage: 'tone(pin,Hz) ou tone(pin,Hz,duréeMs), noTone(pin). 1..20000 Hz, 0..60000 ms. Timer2 peut perturber PWM D3/D11.',
    simulation: 'Moniteur de broche et fréquence. Utiliser noTone pour revenir au silence affiché, la durée seule ne remet pas cet état à zéro.',
  },
  ultrasonic: {
    reference: 'HC-SR04',
    blocs: ['ultrasonic_distance'],
    usage: 'Expression ab_ultrasonic(trig,echo,30000,unité). TRIG sortie impulsion 10 µs, ECHO entrée, délai maximal en µs. Codes unité 0 = cm, 1 = mm, 2 = pouces. Sans écho renvoie 0.',
    simulation: 'Distance interne en cm initialement 0, conversion arrondie. Aucun sonar physique ni curseur de distance.',
  },
  matrix: {
    reference: 'MAX7219, une matrice LED 8×8',
    blocs: ['matrix_draw', 'matrix_custom'],
    usage: 'LedControl.h. Broches fixes LedControl lc = LedControl(12,11,10,1); déclarer const byte matrix_Nom_0[8] avec 8 octets de lignes. lc.setIntensity(0,8); for(int row=0;row<8;row++){lc.setRow(0,row,matrix_Nom_0[row]);} Intensité 1..15.',
    simulation: '64 cellules, motif ou grille personnalisée. Pas de protocole électrique simulé.',
  },
  lcd: {
    reference: 'HD44780 avec adaptateur I²C PCF8574',
    blocs: ['lcd_i2c', 'lcd_value', 'lcd_format', 'lcd_glyph', 'lcd_progress', 'lcd_menu', 'lcd_page', 'lcd_scroll', 'lcd_cursor', 'lcd_region', 'lcd_indicator'],
    usage: 'Wire.h. ab_lcdBegin(39,16) dans setup, adresse 7 bits par défaut 0x27 à vérifier, 16 ou 20 colonnes. ab_lcdCursor(colonne,ligne) depuis 0, ab_lcdPrint("texte"), ab_lcdCommand(1) efface, ab_lcdBacklight(1 ou 0).',
    simulation: '16×2 initial, 2 lignes, 8 glyphes 5×8. Retour à la ligne et bouclage. Pas de détection de l’adresse réelle.',
  },
}

// Périphériques du moteur de simulation sans vignette dans le catalogue de câblage.
const extra: Partial<Record<BlockKey, string>> = {
  dc_motor: 'Moteur CC sur pont en H, jamais en direct sur GPIO. IN1/IN2 direction, PWM 0..255. Simulation de vitesse, sens, roue libre et frein. Import des GPIO sans garantie de reconstruction du bloc moteur.',
  stepper_motor: 'Driver A4988 ou DRV8825 alimenté séparément. ab_stepperBegin(step,dir), ab_stepperSetSpeed(1..2000 pas/s), ab_stepperBusy(). Position et cible simulées, déplacement non bloquant.',
  shift_register: '74HC595, ab_shiftWrite(data,clock,latch,valeur), octet 0..255, bits 0..7 simulés.',
  neopixel_strip: 'WS2812 GRB sur MOSI D11 fixe. ab_wsBegin(1..32), ab_wsPixel(index,R,G,B) depuis 0, canaux 0..255, ab_wsShow(), ab_wsClear(), ab_wsRainbow(). Éviter les conflits SPI.',
  analog_joystick: 'Joystick analogique. ab_joystick(mode,A0,A1,2,80), modes 0 X, 1 Y, 2 direction, 3 bouton actif bas, 4 angle. Axes virtuels centrés sur 512, zone morte 0..511.',
  rotary_encoder: 'Encodeur quadrature incrémental. ab_encoder(pinA,pinB,mode), 0 position, 1 direction, 2 incrément. ab_encoderReset(pinA). Lecture par scrutation, éviter les longs délais.',
  eeprom_memory: 'EEPROM Uno 1024 octets, adresses 0..1023, valeurs 0..255.',
  i2c_bus: 'Wire, SDA A4, SCL A5, adresse 1..127. Simulation du dernier octet par adresse, lecture absente -1.',
  spi_bus: 'SPI matériel SS D10, MOSI D11, MISO D12, SCK D13. Sans périphérique simulé, transfert reçu 255.',
  pulse_measure: 'pulseIn(pin,HIGH ou LOW,timeout en µs). Simulation sans impulsion complète, résultat 0.',
  external_interrupt: 'Interruptions externes D2/D3, comptage des fronts sur entrées virtuelles.',
  serial_begin: 'UART RX D0, TX D1. Serial.begin(9600) ou Serial.begin(115200) dans setup. Console et file de réception virtuelles, distinctes du port USB.',
}

const kinds: WiringSignalKind[] = ['digital', 'analog', 'ground', 'power', 'sda', 'scl']
export const simulationReferences = {
  carte: 'Arduino Uno R3, ATmega328P AVR 16 MHz, logique 5 V, ADC 10 bits, PWM D3/D5/D6/D9/D10/D11.',
  brochesCompatibles: Object.fromEntries(kinds.map(kind => [kind, connectorPins(kind)])),
  catalogue: wiringCatalog.map(({ type, title, connectors }) => ({
    type, title, ...wired[type], connecteurs: connectors.map(({ name, kind, defaultPin }) => ({ name, kind, defaultPin })),
  })),
  motifsMatrice: Object.keys(matrixPatterns),
  horsPaletteCablage: (Object.keys(extra) as BlockKey[]).map(bloc => ({
    bloc, usage: extra[bloc],
    defauts: Object.fromEntries((blockDefinitions[bloc].fields ?? []).map(field =>
      [field.name, field.default ?? field.options?.[0]])),
  })),
}

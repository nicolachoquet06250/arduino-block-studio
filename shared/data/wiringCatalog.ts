// Catalogue réel des composants de câblage Arduino Uno (SPEC-64),
// partagé client/serveur : l'éditeur de câblage (app/services/
// wiringEditor.ts) et la recherche Aide / Support IA (SPEC-87, extraits
// présélectionnés côté serveur comme côté navigateur) lisent la même
// source, donc aucun composant ni broche par défaut ne peut diverger.
export const DIGITAL_PINS = Array.from({ length: 14 }, (_, i) => 'D' + i)
export const ANALOG_PINS = Array.from({ length: 6 }, (_, i) => 'A' + i)
export const WIRING_PINS = [...DIGITAL_PINS, ...ANALOG_PINS, '5V', 'GND'] as const
export type WiringType = 'led' | 'button' | 'servo' | 'buzzer' | 'potentiometer' | 'ultrasonic' | 'lcd' | 'matrix'
export type WiringSignalKind = 'digital' | 'analog' | 'power' | 'ground' | 'sda' | 'scl'
export interface WiringConnector { name: string; kind: WiringSignalKind; defaultPin: string }

export const wiringCatalog: { type: WiringType; title: string; icon: string; connectors: WiringConnector[] }[] = [
  { type:'led', title:'LED + résistance 220 Ω', icon:'fa-lightbulb', connectors:[{name:'SIG',kind:'digital',defaultPin:'D13'},{name:'GND',kind:'ground',defaultPin:'GND'}] },
  { type:'button', title:'Bouton poussoir', icon:'fa-toggle-on', connectors:[{name:'SIG',kind:'digital',defaultPin:'D2'},{name:'GND',kind:'ground',defaultPin:'GND'}] },
  { type:'servo', title:'Servomoteur', icon:'fa-gears', connectors:[{name:'SIG',kind:'digital',defaultPin:'D9'},{name:'5V',kind:'power',defaultPin:'5V'},{name:'GND',kind:'ground',defaultPin:'GND'}] },
  { type:'buzzer', title:'Buzzer', icon:'fa-volume-high', connectors:[{name:'SIG',kind:'digital',defaultPin:'D8'},{name:'GND',kind:'ground',defaultPin:'GND'}] },
  { type:'potentiometer', title:'Potentiomètre', icon:'fa-sliders', connectors:[{name:'OUT',kind:'analog',defaultPin:'A0'},{name:'5V',kind:'power',defaultPin:'5V'},{name:'GND',kind:'ground',defaultPin:'GND'}] },
  { type:'ultrasonic', title:'Capteur ultrasonique HC-SR04', icon:'fa-wave-square', connectors:[{name:'TRIG',kind:'digital',defaultPin:'D6'},{name:'ECHO',kind:'digital',defaultPin:'D7'},{name:'5V',kind:'power',defaultPin:'5V'},{name:'GND',kind:'ground',defaultPin:'GND'}] },
  { type:'matrix', title:'Matrice LED MAX7219', icon:'fa-border-all', connectors:[{name:'DIN',kind:'digital',defaultPin:'D12'},{name:'CLK',kind:'digital',defaultPin:'D11'},{name:'CS',kind:'digital',defaultPin:'D10'},{name:'5V',kind:'power',defaultPin:'5V'},{name:'GND',kind:'ground',defaultPin:'GND'}] },
  { type:'lcd', title:'Afficheur LCD I²C', icon:'fa-display', connectors:[{name:'SDA',kind:'sda',defaultPin:'A4'},{name:'SCL',kind:'scl',defaultPin:'A5'},{name:'5V',kind:'power',defaultPin:'5V'},{name:'GND',kind:'ground',defaultPin:'GND'}] },
]

/** Broches compatibles avec un type de signal (éditeur + validation IA Aide). */
export function connectorPins(kind: WiringSignalKind): string[] {
  if (kind === 'ground') return ['GND']
  if (kind === 'power') return ['5V']
  if (kind === 'analog') return ANALOG_PINS
  if (kind === 'sda') return ['A4']
  if (kind === 'scl') return ['A5']
  return [...DIGITAL_PINS, ...ANALOG_PINS]
}

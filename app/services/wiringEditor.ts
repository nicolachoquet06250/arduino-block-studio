import { blockDefinitions } from '#shared/data/blocks'
import { physicalPin, pinLabel } from '~/services/pinDiagnostics'
import type { Block } from '#shared/types/blocks'

export const DIGITAL_PINS = Array.from({ length: 14 }, (_, i) => 'D' + i)
export const ANALOG_PINS = Array.from({ length: 6 }, (_, i) => 'A' + i)
export const WIRING_PINS = [...DIGITAL_PINS, ...ANALOG_PINS, '5V', 'GND'] as const
export type WiringType = 'led' | 'button' | 'servo' | 'buzzer' | 'potentiometer' | 'ultrasonic' | 'lcd' | 'matrix'
export type WiringSignalKind = 'digital' | 'analog' | 'power' | 'ground' | 'sda' | 'scl'
export interface WiringConnector { name: string; kind: WiringSignalKind; defaultPin: string }
export interface WiringDevice { id: string; type: WiringType; label: string; x: number; y: number; pins: Record<string, string>; linkedBlockId?: string }
export interface WiringWarning { id: string; severity: 'warning' | 'error'; title: string; message: string; deviceIds: string[] }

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
const types = new Set(wiringCatalog.map(item => item.type))
export function connectorPins(kind: WiringSignalKind): string[] {
  if (kind === 'ground') return ['GND']
  if (kind === 'power') return ['5V']
  if (kind === 'analog') return ANALOG_PINS
  if (kind === 'sda') return ['A4']
  if (kind === 'scl') return ['A5']
  return [...DIGITAL_PINS,...ANALOG_PINS]
}
export function isWiringType(value: unknown): value is WiringType {
  return typeof value === 'string' && types.has(value as WiringType)
}
export function wiringDefinition(type: WiringType) {
  return wiringCatalog.find(item => item.type === type)!
}
export function createWiringDevice(type: WiringType, id: string, index: number): WiringDevice {
  const definition = wiringDefinition(type)
  return {
    id, type, label: definition.title,
    x: index % 2 === 0 ? 45 : 635, y: Math.min(380, 55 + Math.floor(index / 2) * 86),
    pins: Object.fromEntries(definition.connectors.map(c => [c.name, c.defaultPin])),
  }
}
/** Reject malformed/unbounded imported schematics before they can reach Vue SVG output. */
export function normalizeWiring(value: unknown): WiringDevice[] {
  if (!Array.isArray(value) || value.length > 40) throw new Error('Schéma de câblage invalide (maximum 40 périphériques).')
  const ids = new Set<string>()
  return value.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Périphérique de câblage invalide.')
    const raw = item as Record<string, unknown>
    if (typeof raw.id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(raw.id) || ids.has(raw.id) ||
      !isWiringType(raw.type) || typeof raw.label !== 'string' || !raw.label.trim() || raw.label.length > 70 ||
      typeof raw.x !== 'number' || !Number.isFinite(raw.x) || raw.x < 0 || raw.x > 850 ||
      typeof raw.y !== 'number' || !Number.isFinite(raw.y) || raw.y < 0 || raw.y > 480 ||
      typeof raw.pins !== 'object' || !raw.pins || Array.isArray(raw.pins) ||
      (raw.linkedBlockId !== undefined && (typeof raw.linkedBlockId !== 'string' || raw.linkedBlockId.length > 128))) {
      throw new Error('Périphérique de câblage invalide.')
    }
    const def = wiringDefinition(raw.type)
    const pinValues = raw.pins as Record<string, unknown>
    if (Object.keys(pinValues).length !== def.connectors.length || !def.connectors.every(c =>
      typeof pinValues[c.name] === 'string' && connectorPins(c.kind).includes(pinValues[c.name] as string))) {
      throw new Error('Broches de câblage incompatibles avec le composant.')
    }
    ids.add(raw.id)
    return { id: raw.id, type: raw.type, label: raw.label.trim(), x: raw.x, y: raw.y,
      pins: Object.fromEntries(def.connectors.map(c => [c.name, pinValues[c.name] as string])),
      ...(raw.linkedBlockId ? { linkedBlockId: raw.linkedBlockId as string } : {}) }
  })
}
export function boardPinPoint(pin: string): { x: number; y: number } | null {
  if (pin === '5V') return { x: 385, y: 78 }
  if (pin === 'GND') return { x: 454, y: 78 }
  if (/^D(?:[0-9]|1[0-3])$/.test(pin)) return { x: 332, y: 139 + Number(pin.slice(1)) * 16 }
  if (/^A[0-5]$/.test(pin)) return { x: 522, y: 154 + Number(pin.slice(1)) * 28 }
  return null
}
export function wiringIssues(devices: readonly WiringDevice[]): WiringWarning[] {
  const issues: WiringWarning[] = []
  const claims = new Map<string, WiringDevice[]>()
  for (const item of devices) {
    const own = new Set<string>()
    for (const conn of wiringDefinition(item.type).connectors) {
      const pin = item.pins[conn.name]
      if (!pin || pin === 'GND' || pin === '5V' || ['SDA','SCL'].includes(conn.name)) continue
      if (own.has(pin)) issues.push({id:'same-'+item.id+'-'+pin,severity:'error',
        title:'Signaux du même composant sur '+pin, message:item.label+' utilise '+pin+' pour plusieurs signaux.',deviceIds:[item.id]})
      own.add(pin)
      claims.set(pin,[...(claims.get(pin)??[]),item])
      if (pin === 'D0' || pin === 'D1') issues.push({id:'uart-'+item.id+'-'+pin,severity:'warning',
        title:'Port série réservé '+pin, message:'D0/D1 peuvent être occupées par la connexion USB UART.',deviceIds:[item.id]})
    }
  }
  for (const [pin,list] of claims) {
    const distinct=[...new Map(list.map(item=>[item.id,item])).values()]
    if (distinct.length > 1) issues.push({id:'shared-'+pin,severity:'warning',
      title:'Broche partagée '+pin, message:'Plusieurs périphériques utilisent '+pin+' : '+distinct.map(i=>i.label).join(', ')+'.',
      deviceIds:distinct.map(item=>item.id)})
  }
  return issues
}
const pinFields: Record<WiringType, Readonly<Record<string, string>>> = {
  led: { SIG: 'pin' }, button: { SIG: 'pin' }, servo: { SIG: 'pin' },
  buzzer: { SIG: 'pin' }, potentiometer: { OUT: 'pin' },
  ultrasonic: { TRIG: 'trig', ECHO: 'echo' }, lcd: {}, matrix: {},
}

export function wiringPinField(type: WiringType, signal: string) {
  return pinFields[type][signal]
}

export function wiringPinValue(pin: string) {
  return pin.startsWith('D') ? Number(pin.slice(1)) : pin
}

function signalConnectors(type: WiringType) {
  return wiringDefinition(type).connectors.filter(c => c.kind !== 'power' && c.kind !== 'ground')
}

function wiringSignature(type: WiringType, pins: Record<string, string>) {
  return type + '|' + signalConnectors(type).map(c => pins[c.name]).join(':')
}

interface WiringCandidate {
  id: string
  type: WiringType
  pins: Record<string, string>
  block?: Block
}

function* wiringCandidates(tree: readonly Block[]): Generator<WiringCandidate> {
  for (const block of tree) {
    let type: WiringType | undefined
    switch (block.key) {
      case 'digital_write': case 'analog_write': type = 'led'; break
      case 'digital_read': case 'button_debounce': type = 'button'; break
      case 'servo_write': type = 'servo'; break
      case 'buzzer': type = 'buzzer'; break
      case 'analog_read': type = 'potentiometer'; break
      case 'ultrasonic_distance': type = 'ultrasonic'; break
      case 'matrix_draw': case 'matrix_custom': type = 'matrix'; break
      case 'lcd_i2c': type = 'lcd'; break
    }
    const id = 'wire-' + block.id.replace(/[^a-zA-Z0-9_-]/g, '-')
    if (type) {
      const pins: Record<string, string> = {}
      const signals = signalConnectors(type)
      for (const signal of signals) {
        const field = wiringPinField(type, signal.name)
        const pin = field ? physicalPin(block.fields[field]) : null
        pins[signal.name] = field ? (pin === null ? '' : pinLabel(pin)) : signal.defaultPin
      }
      if (signals.every(signal => connectorPins(signal.kind).includes(pins[signal.name]!))) {
        yield { id, type, pins, block }
      }
    }

    // Serial placeholders describe readings of a specific analog input.
    for (const value of Object.values(block.fields)) {
      if (typeof value !== 'string') continue
      for (const [, index] of value.matchAll(/\{A([0-5])\}/g)) {
        yield { id: 'wire-analog-' + block.id + '-' + index, type: 'potentiometer', pins: { OUT: 'A' + index } }
      }
    }
    yield* wiringCandidates(block.children)
  }
}

function importedDevice(candidate: WiringCandidate, index: number, pins = candidate.pins) {
  const node = createWiringDevice(candidate.type, candidate.id, index)
  if (candidate.block) node.linkedBlockId = candidate.block.id
  node.pins = { ...node.pins, ...pins }
  return node
}

/** Examples describe existing circuits, so repeated operations on a pin share a component. */
export function wiringDevicesFromBlocks(blocks: readonly Block[], existing: readonly WiringDevice[]): WiringDevice[] {
  const found: WiringDevice[] = []
  const signatures = new Set(existing.map(node => wiringSignature(node.type, node.pins)))
  for (const candidate of wiringCandidates(blocks)) {
    if (existing.length + found.length >= 40) break
    const signature = wiringSignature(candidate.type, candidate.pins)
    if (signatures.has(signature)) continue
    found.push(importedDevice(candidate, existing.length + found.length))
    signatures.add(signature)
  }
  return found
}

function availableSignalPins(candidate: WiringCandidate, occupied: ReadonlySet<string>,
  getAlternatives: (signal: WiringConnector) => readonly string[],
) {
  const pins: Record<string, string> = {}
  const used = new Set(occupied)
  // Keep the requested pins already available before assigning alternatives for other signals.
  const signals = signalConnectors(candidate.type)
    .sort((a, b) => Number(used.has(candidate.pins[a.name]!)) - Number(used.has(candidate.pins[b.name]!)))
  for (const signal of signals) {
    const requested = candidate.pins[signal.name]!
    const alternatives = [...getAlternatives(signal)]
    const origin = boardPinPoint(requested)!
    const distance = (pin: string) => {
      const point = boardPinPoint(pin)!
      return Math.hypot(point.x - origin.x, point.y - origin.y)
    }
    const pin = [requested, ...alternatives.sort((a, b) => distance(a) - distance(b) || a.localeCompare(b, 'fr', { numeric: true }))]
      .find(pin => !used.has(pin) && connectorPins(signal.kind).includes(pin))
    if (!pin) return null
    pins[signal.name] = pin
    used.add(pin)
  }
  return pins
}

function occupiedSignalPins(devices: readonly WiringDevice[]) {
  return new Set(devices.flatMap(device =>
    signalConnectors(device.type).map(signal => device.pins[signal.name]!)))
}

export function createAvailableWiringDevice(type: WiringType, id: string, existing: readonly WiringDevice[]) {
  const device = createWiringDevice(type, id, existing.length)
  const pins = availableSignalPins(
    { id, type, pins: device.pins },
    occupiedSignalPins(existing),
    signal => connectorPins(signal.kind),
  )
  if (!pins) return null
  return { ...device, pins: { ...device.pins, ...pins } }
}

export function planWiringImport(blocks: readonly Block[], existing: readonly WiringDevice[]) {
  const devices: WiringDevice[] = []
  const errors = new Set<string>()
  const occupied = occupiedSignalPins(existing)
  const linked = new Set(existing.map(device => device.linkedBlockId))
  const ids = new Set(existing.map(device => device.id))
  const signatures = new Set(existing.map(device => wiringSignature(device.type, device.pins)))
  const unmatched = existing.filter(device => !device.linkedBlockId)
  for (const candidate of wiringCandidates(blocks)) {
    if ((candidate.block && linked.has(candidate.block.id)) || ids.has(candidate.id)) continue
    const signature = wiringSignature(candidate.type, candidate.pins)
    if (!candidate.block && signatures.has(signature)) continue
    const match = candidate.block ? unmatched.findIndex(node => wiringSignature(node.type, node.pins) === signature) : -1
    if (match >= 0) {
      unmatched.splice(match, 1)
      continue
    }
    if (existing.length + devices.length >= 40) {
      errors.add('Le schéma contient déjà le maximum de 40 périphériques.')
      break
    }
    const pins = availableSignalPins(candidate, occupied, signal => {
      const field = wiringPinField(candidate.type, signal.name)
      const options = field && candidate.block
        ? blockDefinitions[candidate.block.key].fields?.find(definition => definition.name === field)?.options ?? []
        : []
      return options.flatMap(value => {
        const pin = physicalPin(value)
        return pin === null ? [] : [pinLabel(pin)]
      })
    })
    if (!pins) {
      const title = wiringDefinition(candidate.type).title
      errors.add(title + ' : aucune broche compatible libre pour ajouter le composant.')
      continue
    }
    devices.push(importedDevice(candidate, existing.length + devices.length, pins))
    ids.add(candidate.id)
    signatures.add(wiringSignature(candidate.type, pins))
    Object.values(pins).forEach(pin => occupied.add(pin))
  }
  return { devices, errors: [...errors] }
}

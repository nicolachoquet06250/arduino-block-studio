import { blockDefinitions } from '#shared/data/blocks'
import {
  isFieldBuiltin, isFieldFunctionCall, isFieldOperation,
  type Block, type FieldValue,
} from '#shared/types/blocks'

export interface PinDiagnostic {
  id: string
  severity: 'error' | 'warning' | 'info'
  title: string
  message: string
  pin: string | null
  blockIds: string[]
}
type Mode = 'input' | 'output' | 'bus' | 'config'
interface Claim { pin: number; owner: string; blockId: string; mode: Mode; detail: string; setting?: string }
const PWM_PINS = new Set([3, 5, 6, 9, 10, 11])
const PIN_COUNT = 20

export function physicalPin(value: FieldValue | undefined): number | null {
  if (typeof value === 'number') return Number.isInteger(value) && value >= 0 && value < PIN_COUNT ? value : null
  if (typeof value === 'string') {
    if (/^A[0-5]$/.test(value)) return 14 + Number(value[1])
    if (/^\d{1,2}$/.test(value)) {
      const pin = Number(value)
      return pin < PIN_COUNT ? pin : null
    }
  }
  return null
}
export function pinLabel(pin: number): string { return pin >= 14 ? 'A' + (pin - 14) : 'D' + pin }

export function analyzePinResources(blocks: readonly Block[]): PinDiagnostic[] {
  const claims: Claim[] = []
  const diagnostics: PinDiagnostic[] = []
  const add = (pin: number, owner: string, blockId: string, mode: Mode, detail: string, setting?: string) => {
    claims.push({ pin, owner, blockId, mode, detail, setting })
  }
  const claim = (value: FieldValue | undefined, owner: string, blockId: string, mode: Mode, detail: string, setting?: string) => {
    const pin = physicalPin(value)
    if (pin !== null) add(pin, owner, blockId, mode, detail, setting)
    else if (value !== undefined) diagnostics.push({
      id: `dynamic-${blockId}-${detail.replace(/[^a-z]+/gi,'-')}`, severity: 'info',
      title: 'Broche non déterminable', message: `${detail} : la broche est calculée à l'exécution et ne peut pas être vérifiée statiquement.`,
      pin: null, blockIds: [blockId],
    })
  }
  let servoUsed = false, toneUsed = false
  const watch = (block: Block, key: string, fields: Record<string, FieldValue>) => {
    const id = block.id
    const get = (name: string) => fields[name]
    const title = blockDefinitions[key as keyof typeof blockDefinitions]?.title ?? key
    const pin = (name: string) => physicalPin(get(name))
    const unique = (suffix: string) => `${title}:${suffix}`
    const pair = (a: string, b: string) => `${pin(a) ?? '?'}:${pin(b) ?? '?'}`
    const distinct = (fields: string[]) => {
      const selected = fields.map(name => ({name,pin:pin(name)})).filter((item): item is {name:string;pin:number}=>item.pin !== null)
      if (new Set(selected.map(item => item.pin)).size !== selected.length) diagnostics.push({
        id:`short-${id}-${key}`,severity:'error',title:'Broches de périphérique identiques',
        message:`${title} utilise la même broche pour plusieurs signaux : ${fields.join(', ')}.`,
        pin:selected.find(item => selected.filter(other => other.pin === item.pin).length > 1)?.pin === undefined ? null : pinLabel(selected.find(item => selected.filter(other => other.pin === item.pin).length > 1)!.pin),blockIds:[id],
      })
    }
    switch (key) {
      case 'pin_mode':
        claim(get('pin'),'Mode GPIO',id,'config','Configuration de broche',String(get('mode') ?? ''))
        break
      case 'digital_write':
        claim(get('pin'), 'GPIO:' + String(pin('pin')), id,'output','Écriture numérique')
        break
      case 'analog_write':
        claim(get('pin'), 'PWM:' + String(pin('pin')), id,'output','Sortie PWM')
        if (pin('pin') !== null && !PWM_PINS.has(pin('pin')!)) diagnostics.push({
          id: `pwm-invalid-${id}`,severity:'error', title:'PWM indisponible',
          message:`${pinLabel(pin('pin')!)} ne permet pas la modulation PWM sur Arduino Uno.`,
          pin:pinLabel(pin('pin')!),blockIds:[id],
        })
        break
      case 'digital_read': case 'button_debounce':
        claim(get('pin'),'INPUT:' + String(pin('pin')),id,'input','Lecture numérique')
        break
      case 'analog_read':
        claim(get('pin'),'ANALOG:' + String(pin('pin')),id,'input','Lecture analogique')
        break
      case 'servo_write':
        servoUsed = true
        claim(get('pin'),unique(String(pin('pin'))),id,'output','Servomoteur')
        break
      case 'buzzer':
        toneUsed = true
        claim(get('pin'),unique(String(pin('pin'))),id,'output','Buzzer')
        break
      case 'dc_motor': {
        const owner = unique(`${pair('in1','in2')}:${pin('pwm') ?? '?'}`)
        claim(get('in1'),owner,id,'output','Moteur DC IN1')
        claim(get('in2'),owner,id,'output','Moteur DC IN2')
        claim(get('pwm'),owner,id,'output','Moteur DC PWM')
        distinct(['in1','in2','pwm'])
        break
      }
      case 'stepper_motor': {
        const owner = unique(pair('stepPin','dirPin'))
        claim(get('stepPin'),owner,id,'output','Driver STEP')
        claim(get('dirPin'),owner,id,'output','Driver DIR')
        distinct(['stepPin','dirPin'])
        break
      }
      case 'rotary_encoder': {
        const owner=unique(pair('pinA','pinB'))
        claim(get('pinA'),owner,id,'input','Encodeur A')
        claim(get('pinB'),owner,id,'input','Encodeur B')
        distinct(['pinA','pinB'])
        break
      }
      case 'analog_joystick': {
        const owner=unique(pair('xPin','yPin'))
        claim(get('xPin'),owner,id,'input','Joystick X')
        claim(get('yPin'),owner,id,'input','Joystick Y')
        claim(get('buttonPin'),owner,id,'input','Joystick bouton')
        distinct(['xPin','yPin'])
        break
      }
      case 'ultrasonic_distance': {
        const owner=unique(pair('trig','echo'))
        claim(get('trig'),owner,id,'output','Ultrason TRIG')
        claim(get('echo'),owner,id,'input','Ultrason ECHO')
        distinct(['trig','echo'])
        break
      }
      case 'shift_register': {
        const owner=unique(`${pin('dataPin') ?? '?'}:${pin('clockPin') ?? '?'}:${pin('latchPin') ?? '?'}`)
        for(const [field,label] of [['dataPin','74HC595 DATA'],['clockPin','74HC595 CLOCK'],['latchPin','74HC595 LATCH']] as const)
          claim(get(field),owner,id,'output',label)
        distinct(['dataPin','clockPin','latchPin'])
        break
      }
      case 'external_interrupt':
        claim(get('pin'),'INT:' + String(pin('pin')),id,'input','Interruption externe')
        break
      case 'neopixel_strip':
        add(11,'WS2812-SPI',id,'bus','NeoPixel MOSI')
        break
      case 'spi_bus':
        for (const p of [10,11,12,13]) add(p,'SPI',id,'bus','Bus SPI')
        break
      case 'i2c_bus': case 'lcd_i2c': case 'lcd_value': case 'lcd_format':
      case 'lcd_glyph': case 'lcd_progress': case 'lcd_menu': case 'lcd_page':
      case 'lcd_scroll': case 'lcd_cursor': case 'lcd_region': case 'lcd_indicator':
        add(18,'I2C',id,'bus','I²C SDA')
        add(19,'I2C',id,'bus','I²C SCL')
        break
      case 'serial_begin': case 'serial_print': case 'serial_read': case 'serial_available':
        add(0,'UART',id,'bus','Série RX')
        add(1,'UART',id,'bus','Série TX')
        break
    }
  }
  const scanField = (block: Block, value: FieldValue | undefined, depth = 0): void => {
    if (depth > 15 || value === undefined) return
    if (isFieldBuiltin(value)) {
      watch(block, value.key, value.args)
      for(const child of Object.values(value.args)) scanField(block,child,depth+1)
    } else if(isFieldFunctionCall(value)) {
      for(const child of Object.values(value.args)) scanField(block,child,depth+1)
    } else if(isFieldOperation(value)) {
      scanField(block,value.left,depth+1);scanField(block,value.right,depth+1)
    }
  }
  const scan = (list: readonly Block[]): void => {
    for(const block of list) {
      watch(block,block.key,block.fields)
      for(const value of Object.values(block.fields)) scanField(block,value)
      scan(block.children)
    }
  }
  scan(blocks)
  const map = new Map<number,Claim[]>()
  for (const item of claims) map.set(item.pin,[...(map.get(item.pin)??[]),item])
  for (const [pin, items] of map) {
    const configs = items.filter(item => item.mode === 'config')
    const active = items.filter(item => item.mode !== 'config')
    const groups = [...new Set(active.map(item => item.owner))]
    const distinct = [...new Set(active.flatMap(item => item.blockId))]
    const p = pinLabel(pin)
    if (groups.length > 1) {
      const outputGroups = new Set(active.filter(item => item.mode !== 'input').map(item => item.owner))
      const severity = outputGroups.size && groups.some(group => !outputGroups.has(group)) || outputGroups.size > 1 ?
        'error' : 'warning'
      diagnostics.push({id:`pin-${pin}`,severity,
        title:`${severity === 'error' ? 'Conflit' : 'Partage'} de broche ${p}`,
        message:`La broche ${p} est utilisée par plusieurs fonctions : ${[...new Set(active.map(item => item.detail))].join(', ')}.`,
        pin:p,blockIds:distinct})
    }
    for(const config of configs) {
      const needsOut=active.some(item=>item.mode==='output'||item.mode==='bus')
      const needsIn=active.some(item=>item.mode==='input')
      if((config.setting==='OUTPUT'&&needsIn)||(config.setting!=='OUTPUT'&&needsOut)) diagnostics.push({
        id:`config-${config.blockId}-${pin}`,severity:'warning',title:`Configuration de ${p} incompatible`,
        message:`La configuration ${config.setting || 'inconnue'} peut entrer en conflit avec les utilisations de ${p}.`,
        pin:p,blockIds:[config.blockId,...distinct]})
    }
  }
  if (servoUsed || toneUsed) for (const claim of claims.filter(item => item.owner.startsWith('PWM:'))) {
    if ((servoUsed && [9,10].includes(claim.pin)) || (toneUsed && [3,11].includes(claim.pin))) diagnostics.push({
      id:`timer-${claim.blockId}-${claim.pin}`, severity:'warning', title:`Timer Arduino Uno : ${pinLabel(claim.pin)}`,
      message:servoUsed && [9,10].includes(claim.pin) ?
        'La bibliothèque Servo utilise Timer1 et peut désactiver le PWM sur D9/D10.' :
        'tone() utilise Timer2 et peut perturber le PWM sur D3/D11.',
      pin:pinLabel(claim.pin),blockIds:[claim.blockId,...claims.filter(c=>
        servoUsed && c.owner.startsWith('Pivoter Servomoteur')||toneUsed && c.owner.startsWith('Buzzer')).map(c=>c.blockId)],
    })
  }
  return diagnostics.slice(0,120)
}

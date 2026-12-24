// Visuel unique du câblage Arduino Uno (SPEC-64 + SPEC-87, correction
// Nicolas 2026-12-19 : « Le câblage svg doit ressembler à celui qui
// est dans l'éditeur »). Source de vérité partagée : l'éditeur de
// câblage interactif (app/components/WiringEditor.vue) et l'exemple
// SVG de la recherche Aide / Support lisent exactement ces constantes
// et ce rendu — fond sombre à grille pointillée, carte Uno R3
// verticale turquoise, broches D à gauche / A à droite, boîtes
// composants 174×82 et fils courbes colorés par type de signal.
// L'IA ne dessine plus de SVG libre générique : elle choisit un
// composant et des broches du catalogue réel, l'application rend le
// SVG avec ce module, puis le sanitise strictement avant affichage.
import {
  ANALOG_PINS,
  DIGITAL_PINS,
  wiringCatalog,
  type WiringSignalKind,
  type WiringType,
} from '#shared/data/wiringCatalog'

export const WIRING_CANVAS = {
  width: 850,
  height: 480,
  background: '#0b1220',
  gridSize: 18,
  gridDot: '#334155',
} as const

export const WIRING_BOARD = {
  x: 330, y: 64, width: 196, height: 333, rx: 11,
  fill: '#125569', stroke: '#38bdf8', strokeWidth: 2.5,
  header: { x: 348, y: 86, width: 120, height: 35, rx: 4, fill: '#0d384c', stroke: '#26738c' },
  title: { x: 407, y: 102, fill: '#e0f2fe', fontSize: 15, fontWeight: 700, text: 'ARDUINO' },
  subtitle: { x: 407, y: 115, fill: '#67e8f9', fontSize: 10, text: 'UNO R3' },
  chip: { x: 356, y: 249, width: 104, height: 68, rx: 5, fill: '#082f49', stroke: '#67e8f9', opacity: 0.95 },
  chipTitle: { x: 408, y: 275, fill: '#e0f2fe', fontSize: 12, text: 'ATmega328P' },
  chipSubtitle: { x: 408, y: 291, fill: '#7dd3fc', fontSize: 10, text: '16 MHz · AVR' },
  usb: { x: 366, y: 360, width: 91, height: 18, rx: 2, fill: '#0e3e55', stroke: '#67e8f9' },
  usbText: { x: 412, y: 373, fill: '#e0f2fe', fontSize: 9, text: 'USB / ALIMENTATION' },
  digitalPin: { fill: '#0f172a', stroke: '#94a3b8', labelFill: '#e2e8f0' },
  analogPin: { fill: '#0f172a', stroke: '#fbbf24', labelFill: '#fde68a' },
  powerPin: { cx: 385, cy: 78, r: 6, fill: '#ef4444', stroke: '#fecaca', labelFill: '#fecaca', labelY: 61 },
  groundPin: { cx: 454, cy: 78, r: 6, fill: '#64748b', stroke: '#e2e8f0', labelFill: '#cbd5e1', labelY: 61 },
} as const

export const WIRING_DEVICE_BOX = {
  width: 174, height: 82, rx: 6,
  fill: '#111e32', stroke: '#475569', strokeWidth: 1.5,
  selectedStroke: '#38bdf8', selectedStrokeWidth: 2.5,
  accentWidth: 5, accent: '#64748b', selectedAccent: '#38bdf8',
  label: { x: 13, y: 18, fill: '#f1f5f9', fontSize: 11, fontWeight: 600, maxLength: 25 },
  title: { x: 13, y: 38, fill: '#94a3b8', fontSize: 9, maxLength: 29 },
  connector: { r: 4, firstY: 24, stepY: 13 },
  connectorText: { x: 13, firstY: 57, stepY: 7, fill: '#cbd5e1', fontSize: 8, maxLines: 3 },
} as const

export const WIRING_WIRE = { strokeWidth: 2.4, opacity: 0.92 } as const

/** Couleur de fil de l'éditeur, par type de signal. */
export function wiringWireColor(kind: WiringSignalKind): string {
  return kind === 'ground' ? '#94a3b8'
    : kind === 'power' ? '#f87171'
    : kind === 'analog' ? '#fbbf24'
    : kind === 'sda' || kind === 'scl' ? '#c084fc'
    : '#38bdf8'
}

/** Couleur du point connecteur sur la boîte composant (éditeur). */
export function wiringConnectorColor(kind: WiringSignalKind): string {
  return kind === 'ground' ? '#94a3b8'
    : kind === 'power' ? '#f87171'
    : '#38bdf8'
}

/** Point d'une broche sur la carte dessinée par l'éditeur. */
export function boardPinPoint(pin: string): { x: number; y: number } | null {
  if (pin === '5V') return { x: WIRING_BOARD.powerPin.cx, y: WIRING_BOARD.powerPin.cy }
  if (pin === 'GND') return { x: WIRING_BOARD.groundPin.cx, y: WIRING_BOARD.groundPin.cy }
  if (/^D(?:[0-9]|1[0-3])$/.test(pin)) return { x: 332, y: 139 + Number(pin.slice(1)) * 16 }
  if (/^A[0-5]$/.test(pin)) return { x: 522, y: 154 + Number(pin.slice(1)) * 28 }
  return null
}

/** Placement par défaut de l'éditeur : alternance gauche/droite. */
export function wiringDevicePosition(index: number): { x: number; y: number } {
  return {
    x: index % 2 === 0 ? 45 : 635,
    y: Math.min(380, 55 + Math.floor(index / 2) * 86),
  }
}

export interface WiringDiagramDevice {
  type: WiringType
  label?: string
  pins: Record<string, string>
}

const escapeXml = (value: string) => value
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&apos;')

/**
 * Rendu SVG statique, trait pour trait celui de l'éditeur de câblage
 * (mêmes géométries, couleurs, étiquettes et courbes de fils), pour
 * l'exemple généré dans l'Aide. Les dispositifs sont supposés déjà
 * validés contre le catalogue réel (type + broches compatibles).
 */
export function renderWiringDiagramSvg(
  devices: readonly WiringDiagramDevice[],
  options: { gridId?: string, title?: string } = {},
): string {
  const gridId = options.gridId ?? 'wiring-grid'
  const placed = devices.map((device, index) => ({ ...device, ...wiringDevicePosition(index) }))
  const definitionOf = (type: WiringType) => wiringCatalog.find(item => item.type === type)!

  const wires = placed.flatMap((node) =>
    definitionOf(node.type).connectors.flatMap((connector, index) => {
      const pin = node.pins[connector.name]
      const from = pin ? boardPinPoint(pin) : null
      if (!from) return []
      const toX = node.x < 350 ? node.x + WIRING_DEVICE_BOX.width : node.x
      const toY = node.y + WIRING_DEVICE_BOX.connector.firstY + index * WIRING_DEVICE_BOX.connector.stepY
      const bend = (from.x + toX) / 2
      const path = `M${from.x},${from.y} C${bend},${from.y} ${bend},${toY} ${toX},${toY}`
      return [`<path data-wiring-wire="${escapeXml(node.type + '-' + connector.name)}" d="${path}" stroke="${wiringWireColor(connector.kind)}" fill="none" stroke-width="${WIRING_WIRE.strokeWidth}" stroke-linecap="round" opacity="${WIRING_WIRE.opacity}"><title>${escapeXml(connector.name)} → ${escapeXml(pin!)}</title></path>`]
    }))

  const boardPins = [
    ...DIGITAL_PINS.map((name) => {
      const point = boardPinPoint(name)!
      return `<g><rect x="${point.x - 6}" y="${point.y - 6}" width="12" height="12" rx="2" fill="${WIRING_BOARD.digitalPin.fill}" stroke="${WIRING_BOARD.digitalPin.stroke}"/><text x="${point.x + 13}" y="${point.y + 3}" fill="${WIRING_BOARD.digitalPin.labelFill}" font-size="10">${name}</text></g>`
    }),
    ...ANALOG_PINS.map((name) => {
      const point = boardPinPoint(name)!
      return `<g><rect x="${point.x - 6}" y="${point.y - 6}" width="12" height="12" rx="2" fill="${WIRING_BOARD.analogPin.fill}" stroke="${WIRING_BOARD.analogPin.stroke}"/><text x="${point.x - 15}" y="${point.y + 3}" text-anchor="end" fill="${WIRING_BOARD.analogPin.labelFill}" font-size="10">${name}</text></g>`
    }),
  ]

  const boxes = placed.map((node) => {
    const definition = definitionOf(node.type)
    const label = (node.label?.trim() || definition.title).slice(0, WIRING_DEVICE_BOX.label.maxLength)
    const connectors = definition.connectors.map((connector, index) => {
      const circle = `<circle cx="${node.x < 350 ? WIRING_DEVICE_BOX.width : 0}" cy="${WIRING_DEVICE_BOX.connector.firstY + index * WIRING_DEVICE_BOX.connector.stepY}" r="${WIRING_DEVICE_BOX.connector.r}" fill="${wiringConnectorColor(connector.kind)}"/>`
      const text = index < WIRING_DEVICE_BOX.connectorText.maxLines
        ? `<text x="${WIRING_DEVICE_BOX.connectorText.x}" y="${WIRING_DEVICE_BOX.connectorText.firstY + index * WIRING_DEVICE_BOX.connectorText.stepY}" fill="${WIRING_DEVICE_BOX.connectorText.fill}" font-size="${WIRING_DEVICE_BOX.connectorText.fontSize}">${escapeXml(connector.name)} : ${escapeXml(node.pins[connector.name] ?? '')}</text>`
        : ''
      return circle + text
    }).join('')
    return `<g data-wiring-node="${escapeXml(node.type)}" transform="translate(${node.x},${node.y})">`
      + `<rect width="${WIRING_DEVICE_BOX.width}" height="${WIRING_DEVICE_BOX.height}" rx="${WIRING_DEVICE_BOX.rx}" fill="${WIRING_DEVICE_BOX.fill}" stroke="${WIRING_DEVICE_BOX.stroke}" stroke-width="${WIRING_DEVICE_BOX.strokeWidth}"/>`
      + `<rect width="${WIRING_DEVICE_BOX.accentWidth}" height="${WIRING_DEVICE_BOX.height}" rx="2" fill="${WIRING_DEVICE_BOX.accent}"/>`
      + `<text x="${WIRING_DEVICE_BOX.label.x}" y="${WIRING_DEVICE_BOX.label.y}" fill="${WIRING_DEVICE_BOX.label.fill}" font-size="${WIRING_DEVICE_BOX.label.fontSize}" font-weight="${WIRING_DEVICE_BOX.label.fontWeight}">${escapeXml(label)}</text>`
      + `<text x="${WIRING_DEVICE_BOX.title.x}" y="${WIRING_DEVICE_BOX.title.y}" fill="${WIRING_DEVICE_BOX.title.fill}" font-size="${WIRING_DEVICE_BOX.title.fontSize}">${escapeXml(definition.title.slice(0, WIRING_DEVICE_BOX.title.maxLength))}</text>`
      + connectors + '</g>'
  })

  const b = WIRING_BOARD
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIRING_CANVAS.width} ${WIRING_CANVAS.height}" role="img" aria-label="${escapeXml(options.title ?? 'Schéma de câblage Arduino Uno avec fils et composants')}">`
    + `<defs><pattern id="${escapeXml(gridId)}" width="${WIRING_CANVAS.gridSize}" height="${WIRING_CANVAS.gridSize}" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".85" fill="${WIRING_CANVAS.gridDot}"/></pattern></defs>`
    + `<rect x="0" y="0" width="${WIRING_CANVAS.width}" height="${WIRING_CANVAS.height}" fill="${WIRING_CANVAS.background}"/>`
    + `<rect x="0" y="0" width="${WIRING_CANVAS.width}" height="${WIRING_CANVAS.height}" fill="url(#${escapeXml(gridId)})"/>`
    + '<g aria-label="Carte Arduino Uno R3">'
    + `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="${b.rx}" fill="${b.fill}" stroke="${b.stroke}" stroke-width="${b.strokeWidth}"/>`
    + `<rect x="${b.header.x}" y="${b.header.y}" width="${b.header.width}" height="${b.header.height}" rx="${b.header.rx}" fill="${b.header.fill}" stroke="${b.header.stroke}"/>`
    + `<text x="${b.title.x}" y="${b.title.y}" text-anchor="middle" fill="${b.title.fill}" font-size="${b.title.fontSize}" font-weight="${b.title.fontWeight}">${b.title.text}</text>`
    + `<text x="${b.subtitle.x}" y="${b.subtitle.y}" text-anchor="middle" fill="${b.subtitle.fill}" font-size="${b.subtitle.fontSize}">${b.subtitle.text}</text>`
    + `<rect x="${b.chip.x}" y="${b.chip.y}" width="${b.chip.width}" height="${b.chip.height}" rx="${b.chip.rx}" fill="${b.chip.fill}" stroke="${b.chip.stroke}" opacity="${b.chip.opacity}"/>`
    + `<text x="${b.chipTitle.x}" y="${b.chipTitle.y}" text-anchor="middle" fill="${b.chipTitle.fill}" font-size="${b.chipTitle.fontSize}">${b.chipTitle.text}</text>`
    + `<text x="${b.chipSubtitle.x}" y="${b.chipSubtitle.y}" text-anchor="middle" fill="${b.chipSubtitle.fill}" font-size="${b.chipSubtitle.fontSize}">${b.chipSubtitle.text}</text>`
    + `<rect x="${b.usb.x}" y="${b.usb.y}" width="${b.usb.width}" height="${b.usb.height}" rx="${b.usb.rx}" fill="${b.usb.fill}" stroke="${b.usb.stroke}"/>`
    + `<text x="${b.usbText.x}" y="${b.usbText.y}" text-anchor="middle" fill="${b.usbText.fill}" font-size="${b.usbText.fontSize}">${b.usbText.text}</text>`
    + boardPins.join('')
    + `<g><circle cx="${b.powerPin.cx}" cy="${b.powerPin.cy}" r="${b.powerPin.r}" fill="${b.powerPin.fill}" stroke="${b.powerPin.stroke}"/><text x="${b.powerPin.cx}" y="${b.powerPin.labelY}" text-anchor="middle" fill="${b.powerPin.labelFill}" font-size="10">5V</text>`
    + `<circle cx="${b.groundPin.cx}" cy="${b.groundPin.cy}" r="${b.groundPin.r}" fill="${b.groundPin.fill}" stroke="${b.groundPin.stroke}"/><text x="${b.groundPin.cx}" y="${b.groundPin.labelY}" text-anchor="middle" fill="${b.groundPin.labelFill}" font-size="10">GND</text></g>`
    + '</g>'
    + `<g aria-label="Fils du schéma">${wires.join('')}</g>`
    + boxes.join('')
    + '</svg>'
}

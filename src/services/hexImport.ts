import { parseProjectFile, serializeProject, type StudioProject } from '@/services/projects'

/**
 * Import d'un firmware `.hex` vers des blocs (SPEC-67, phase 1).
 *
 * Seuls les firmwares compilés par le Studio avec l'option d'embarquement
 * contiennent le modèle de blocs, dans une section dédiée `.abs_model`.
 * Un `.hex` sans métadonnées embarquées est rejeté avec un message explicite :
 * la décompilation (phase 2, Ghidra) est hors périmètre.
 *
 * Format embarqué (version 1) :
 *   `ABS1` (4 octets ASCII) | version (1 octet = 1) | longueur JSON (4 octets,
 *   little-endian) | JSON UTF-8 compact du projet | CRC32 IEEE (4 octets,
 *   little-endian) calculé sur les octets du JSON.
 * Le JSON est celui de `serializeProject` (`src/services/projects.ts`) : un
 * seul schéma de projet, validé à l'import par `parseProjectFile`.
 */

export const HEX_MAX_SIZE_BYTES = 2 * 1024 * 1024
export const FLASH_SIZE_BYTES = 32768
export const FLASH_LIMIT_BYTES = 32256
export const EMBEDDED_MODEL_MAGIC = 'ABS1'
export const EMBEDDED_MODEL_VERSION = 1
export const EMBEDDED_MODEL_SECTION = '.abs_model'

export const HEX_NO_MODEL_MESSAGE =
  'Ce fichier .hex ne contient pas de modèle de blocs ArduinoBlock Studio. ' +
  'Seuls les firmwares compilés par le Studio avec l’option « Inclure le modèle de blocs » ' +
  'peuvent être réimportés. Pour récupérer un projet, recompilez-le depuis le Studio avec ' +
  'cette option activée, ou importez le sketch .ino d’origine.'

export type HexImportStatus = 'ok' | 'no-model' | 'corrupt' | 'invalid'
export interface HexImportResult {
  ok: boolean
  status: HexImportStatus
  /** Message explicite en cas de rejet (aucun projet créé). */
  error?: string
  project?: StudioProject
  projectName?: string
  blockCount?: number
}

/* ------------------------------------------------------------------ */
/* CRC32 (IEEE 802.3, polynôme 0xEDB88320)                             */
/* ------------------------------------------------------------------ */

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

export function crc32(data: Uint8Array): number {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < data.length; i++) {
    crc = CRC32_TABLE[(crc ^ data[i]!) & 0xFF]! ^ (crc >>> 8)
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

/* ------------------------------------------------------------------ */
/* Construction du modèle embarqué                                     */
/* ------------------------------------------------------------------ */

/** Charge utile binaire du modèle : magique + version + longueur + JSON + CRC32. */
export function buildEmbeddedModelPayload(projectJson: string): Uint8Array {
  const json = new TextEncoder().encode(projectJson)
  const payload = new Uint8Array(4 + 1 + 4 + json.length + 4)
  payload.set(new TextEncoder().encode(EMBEDDED_MODEL_MAGIC), 0)
  payload[4] = EMBEDDED_MODEL_VERSION
  const view = new DataView(payload.buffer)
  view.setUint32(5, json.length, true)
  payload.set(json, 9)
  view.setUint32(9 + json.length, crc32(json), true)
  return payload
}

export function embeddedModelSizeBytes(projectJson: string): number {
  return buildEmbeddedModelPayload(projectJson).length
}

/** Échappe la charge utile en littéral de chaîne C (octal `\ooo` pour les octets non imprimables). */
export function encodeModelAsCString(payload: Uint8Array): string {
  let out = ''
  for (const byte of payload) {
    if (byte === 0x22) out += '\\"'
    else if (byte === 0x5C) out += '\\\\'
    else if (byte >= 0x20 && byte <= 0x7E) out += String.fromCharCode(byte)
    else out += '\\' + byte.toString(8).padStart(3, '0')
  }
  return `"${out}"`
}

/**
 * Déclaration C à insérer dans le sketch avant compilation.
 * `used` empêche l'éditeur de liens (`--gc-sections`, utilisé par la chaîne
 * Arduino) de supprimer la section non référencée ; sans lui, la section
 * `.abs_model` risque de ne pas survivre jusqu'au `.hex`.
 */
export function buildEmbeddedModelDeclaration(projectJson: string): string {
  const payload = buildEmbeddedModelPayload(projectJson)
  return `const char ABS_MODEL[] __attribute__((used, section("${EMBEDDED_MODEL_SECTION}"))) = ${encodeModelAsCString(payload)};`
}

/**
 * Insère la déclaration du modèle dans le sketch, juste avant `void setup()`
 * (ou en tête de fichier si `setup()` n'est pas trouvé). Sans l'option, le
 * sketch est inchangé : `embedModelInSource` n'est appelé que si elle est active.
 *
 * La référence opaque `ab_modelSink` est indispensable : `__attribute__((used))`
 * seul ne protège PAS la section contre `--gc-sections` dans la chaîne avr-gcc
 * WASM (vérifié en e2e : sans référence, le modèle est absent du `.hex`).
 * Prendre l'adresse de `ABS_MODEL` dans du code vivant force le linker à
 * conserver la section ; l'écriture volatile n'a aucun effet observable.
 */
export function embedModelInSource(source: string, projectJson: string): string {
  const declaration = buildEmbeddedModelDeclaration(projectJson)
  const marker = 'void setup()'
  const index = source.indexOf(marker)
  if (index === -1) return `${declaration}\nvolatile unsigned char ab_modelSink;\n${source}`
  const afterSetup = source.indexOf('{', index)
  if (afterSetup === -1) return `${source.slice(0, index)}${declaration}\nvolatile unsigned char ab_modelSink;\n${source.slice(index)}`
  return `${source.slice(0, index)}${declaration}\nvolatile unsigned char ab_modelSink;\n${source.slice(index, afterSetup + 1)}\n  ab_modelSink = (char)((uintptr_t)ABS_MODEL & 0xFF);${source.slice(afterSetup + 1)}`
}

/** Refuse l'embarquement quand le modèle ferait dépasser le budget flash (32 Ko). */
export function checkEmbeddedModelBudget(firmwareUsedBytes: number, modelBytes: number, flashLimitBytes = FLASH_LIMIT_BYTES): void {
  if (firmwareUsedBytes + modelBytes > flashLimitBytes) {
    throw new Error(
      `Modèle de blocs trop volumineux pour être embarqué : ${firmwareUsedBytes + modelBytes} octets ` +
      `(limite : ${flashLimitBytes}). Le modèle n’a pas été tronqué et aucun firmware n’a été produit.`,
    )
  }
}

/* ------------------------------------------------------------------ */
/* Analyse Intel HEX                                                   */
/* ------------------------------------------------------------------ */

function toIntelHexLine(address: number, type: number, data: Uint8Array): string {
  let sum = data.length + (address >> 8) + (address & 0xFF) + type
  for (const byte of data) sum += byte
  const checksum = (-sum) & 0xFF
  const hex = (value: number, width: number) => value.toString(16).toUpperCase().padStart(width, '0')
  return `:${hex(data.length, 2)}${hex(address, 4)}${hex(type, 2)}${[...data].map(b => hex(b, 2)).join('')}${hex(checksum, 2)}`
}

/** Encode des octets en Intel HEX (enregistrements de 16 octets + fin de fichier). */
export function encodeIntelHex(data: Uint8Array, baseAddress = 0): string {
  const lines: string[] = []
  for (let offset = 0; offset < data.length; offset += 16) {
    const chunk = data.slice(offset, offset + 16)
    lines.push(toIntelHexLine(baseAddress + offset, 0, chunk))
  }
  lines.push(':00000001FF')
  return `${lines.join('\n')}\n`
}

/** Reconstruit l'image flash (32 Ko, initialisée à `0xFF`) depuis un texte Intel HEX. */
export function parseIntelHex(source: string): Uint8Array {
  const image = new Uint8Array(FLASH_SIZE_BYTES).fill(0xFF)
  const lines = source.split(/\r?\n/)
  let sawEof = false
  let baseAddress = 0
  let sawData = false
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) continue
    if (!line.startsWith(':') || line.length < 11 || (line.length - 1) % 2 !== 0) {
      throw new Error(`Ligne Intel HEX mal formée : « ${line.slice(0, 40)} ».`)
    }
    const bytes: number[] = []
    for (let i = 1; i < line.length; i += 2) {
      const value = Number.parseInt(line.slice(i, i + 2), 16)
      if (Number.isNaN(value)) throw new Error(`Ligne Intel HEX mal formée : « ${line.slice(0, 40)} ».`)
      bytes.push(value)
    }
    const length = bytes[0]!
    const address = (bytes[1]! << 8) | bytes[2]!
    const type = bytes[3]!
    const data = bytes.slice(4, 4 + length)
    const checksum = bytes[4 + length]
    if (data.length !== length || checksum === undefined) {
      throw new Error(`Ligne Intel HEX mal formée : « ${line.slice(0, 40)} ».`)
    }
    let sum = 0
    for (const byte of bytes) sum += byte
    if ((sum & 0xFF) !== 0) throw new Error('Somme de contrôle Intel HEX invalide.')
    if (type === 0) {
      const absolute = baseAddress + address
      if (absolute < 0 || absolute + length > FLASH_SIZE_BYTES) {
        throw new Error('Adresse Intel HEX hors de la flash de l’ATmega328P (32 Ko).')
      }
      image.set(data, absolute)
      sawData = true
    } else if (type === 1) {
      if (length !== 0) throw new Error('Enregistrement de fin de fichier Intel HEX invalide.')
      sawEof = true
    } else if (type === 4) {
      if (length !== 2) throw new Error('Enregistrement d’adresse linéaire étendue invalide.')
      baseAddress = ((data[0]! << 8) | data[1]!) << 16
    } else {
      throw new Error(`Type d’enregistrement Intel HEX non supporté : ${type.toString(16).padStart(2, '0')}.`)
    }
  }
  if (!sawData) throw new Error('Fichier .hex vide ou sans données.')
  if (!sawEof) throw new Error('Fichier .hex sans enregistrement de fin.')
  return image
}

/** Compte les blocs d'un arbre (récursif). */
function countProjectBlocks(blocks: StudioProject['blocks']): number {
  return blocks.reduce((total, block) => total + 1 + countProjectBlocks(block.children), 0)
}

/**
 * Recherche un modèle embarqué valide dans une image flash.
 * Retourne la première occurrence valide ; un marqueur présent mais corrompu
 * (version, longueur ou CRC) entraîne un rejet explicite, jamais une
 * interprétation silencieuse.
 */
export function findEmbeddedModel(image: Uint8Array): { projectJson: string; offset: number } | null {
  const magic = new TextEncoder().encode(EMBEDDED_MODEL_MAGIC)
  for (let offset = 0; offset + magic.length <= image.length; offset++) {
    let matches = true
    for (let i = 0; i < magic.length; i++) {
      if (image[offset + i] !== magic[i]) { matches = false; break }
    }
    if (!matches) continue
    const version = image[offset + 4]
    if (version === undefined) continue
    if (version !== EMBEDDED_MODEL_VERSION) {
      throw new Error(`Métadonnées corrompues : version ${version} inconnue (version 1 attendue).`)
    }
    if (offset + 9 > image.length) {
      throw new Error('Métadonnées corrompues : longueur manquante.')
    }
    const view = new DataView(image.buffer, image.byteOffset)
    const length = view.getUint32(offset + 5, true)
    if (length > image.length || offset + 9 + length + 4 > image.length) {
      throw new Error('Métadonnées corrompues : longueur incohérente.')
    }
    const jsonBytes = image.slice(offset + 9, offset + 9 + length)
    const expectedCrc = view.getUint32(offset + 9 + length, true)
    if (crc32(jsonBytes) !== expectedCrc) {
      throw new Error('Métadonnées corrompues : CRC32 invalide.')
    }
    return { projectJson: new TextDecoder().decode(jsonBytes), offset }
  }
  return null
}

/**
 * Analyse un fichier `.hex` et en extrait le projet embarqué.
 * Ne lève jamais : chaque rejet est rapporté dans le résultat.
 */
export function parseHex(source: string): HexImportResult {
  if (!source.trim()) {
    return { ok: false, status: 'invalid', error: 'Fichier .hex vide.' }
  }
  if (source.length > HEX_MAX_SIZE_BYTES) {
    return { ok: false, status: 'invalid', error: 'Fichier trop volumineux (maximum 2 Mo).' }
  }
  let image: Uint8Array
  try {
    image = parseIntelHex(source)
  } catch (cause) {
    return { ok: false, status: 'invalid', error: cause instanceof Error ? cause.message : String(cause) }
  }
  let found: { projectJson: string; offset: number } | null
  try {
    found = findEmbeddedModel(image)
  } catch (cause) {
    return { ok: false, status: 'corrupt', error: cause instanceof Error ? cause.message : String(cause) }
  }
  if (!found) {
    return { ok: false, status: 'no-model', error: HEX_NO_MODEL_MESSAGE }
  }
  let project: StudioProject
  try {
    project = parseProjectFile(found.projectJson)
  } catch (cause) {
    return { ok: false, status: 'corrupt', error: `Métadonnées corrompues : ${cause instanceof Error ? cause.message : String(cause)}` }
  }
  return { ok: true, status: 'ok', project, projectName: project.name, blockCount: countProjectBlocks(project.blocks) }
}

/** Sérialise un projet pour l'embarquement (même schéma que l'export JSON). */
export function serializeProjectForEmbedding(project: StudioProject): string {
  return serializeProject(project)
}

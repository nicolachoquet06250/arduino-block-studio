import type { CompileOutput } from 'cpp-compiler'

export type FirmwareFormat = 'hex' | 'bin'

/** Use the local package's real AVR-GCC WASM backend (no synthetic firmware). */
export async function compileFirmware(source: string, onLog?: (message: string) => void): Promise<CompileOutput> {
  const { createArduinoCompiler } = await import('cpp-compiler')
  const root = new URL(import.meta.env.BASE_URL, window.location.origin)
  const assetsBaseUrl = new URL('arduino-toolchain/', root).href
  return createArduinoCompiler({ assetsBaseUrl, onLog }).compile({
    board: 'arduino:avr:uno',
    source,
  })
}

export function verifyFirmware(output: CompileOutput): void {
  if (!output.hex || !output.hex.startsWith(':') || output.usedBytes <= 0 || output.bin.length === 0) {
    throw new Error('Le compilateur n’a pas produit de firmware Intel HEX valide.')
  }
  if (!output.fitsTarget) {
    throw new Error(`Firmware trop volumineux pour Arduino Uno : ${output.usedBytes} octets utilisés (limite : ${output.flashLimitBytes}).`)
  }
}

/** Intel HEX is the correct firmware upload format for an Arduino Uno bootloader. */
export function downloadFirmware(output: CompileOutput, format: FirmwareFormat = 'hex'): void {
  verifyFirmware(output)
  const blob = format === 'hex'
    ? new Blob([output.hex], { type: 'text/plain;charset=utf-8' })
    : new Blob([new Uint8Array(output.bin)], { type: 'application/octet-stream' })
  const href = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = href
    link.download = `arduino-uno-firmware.${format}`
    document.body.appendChild(link)
    link.click()
    link.remove()
  } finally {
    URL.revokeObjectURL(href)
  }
}

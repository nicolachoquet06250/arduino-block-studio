import { describe, expect, it } from 'vitest'
import { formatCompilationFailure, isRetryableCompilationNetworkError } from '@/services/compilerDiagnostics'

const source = [
  '#include <Arduino.h>',
  'void setup() {',
  '  pinMode(13, OUTPUT);',
  '  invalidFunction();',
  '}',
  'void loop() {}',
].join('\n')

describe('firmware diagnostics formatting', () => {
  it('compiler diagnostics: displays AVR-GCC filename, line and the actual generated C++ context', () => {
    const lines = formatCompilationFailure(
      Object.assign(new Error('cc1plus failed: /build/HorangFirmware.cpp:4:3: error: invalidFunction was not declared'), {
        stage: 'avr-toolchain',
      }), source,
    )
    expect(lines.join('\n')).toContain('HorangFirmware.cpp:4:3')
    expect(lines).toContain('Contexte du C++ généré, ligne 4 :')
    expect(lines.join('\n')).toContain('>    4 |   invalidFunction();')
    expect(lines).toContain('Étape signalée par le Worker : avr-toolchain')
  })

  it('compiler diagnostics: includes precise resource URL, browser script and Worker stack', () => {
    const lines = formatCompilationFailure(
      Object.assign(new Error('Failed to fetch manifest: 404'), {
        stage: 'avr-toolchain', filename: 'worker.js', line: 18,
        workerStack: 'Error: manifest 404\n at loadManifest',
        diagnostics: ['Ressource demandée : https://example.test/assets/manifest.json'],
      }), source,
    )
    expect(lines).toContain('Script du Worker : worker.js:18')
    expect(lines).toContain('Ressource demandée : https://example.test/assets/manifest.json')
    expect(lines).toContain('Pile d’erreur du Worker :')
    expect(lines.join('\n')).toContain('at loadManifest')
  })

  it('compiler diagnostics: handles opaque failures without fabricating a compiler location', () => {
    const lines = formatCompilationFailure(new Error('Firmware worker failed'), source)
    expect(lines).toEqual(['Erreur de compilation : Firmware worker failed'])
    expect(lines.join('\n')).not.toContain('Contexte du C++ généré')
  })

  it('compiler diagnostics: never prints a C++ excerpt for an invalid reported line number', () => {
    const lines = formatCompilationFailure(new Error('HorangFirmware.cpp:10000: failure'), source)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toContain('failure')
  })

  it('compiler diagnostics: accepts unexpected non-Error throws and preserves the message', () => {
    expect(formatCompilationFailure('WASM unavailable', source)).toEqual([
      'Erreur de compilation : WASM unavailable',
    ])
  })

  it('retry classifier: accepts transient AVR fetch responses and network failures', () => {
    for (const message of [
      'cc1plus setup failed: Failed to fetch /fs/sysroot/avr/include/avr/io.h: 503 name=Error',
      'Failed to fetch manifest: 429',
      'Failed to fetch /fs/sysroot/avr/include/avr/io.h: 502',
      'HTTP 504 while loading compiler toolchain',
      'TypeError: Failed to fetch',
      'NetworkError when attempting to fetch resource.',
      'net::ERR_INTERNET_DISCONNECTED',
    ]) expect(isRetryableCompilationNetworkError(new Error(message)), message).toBe(true)
  })

  it('retry classifier: rejects missing assets and GCC syntax errors', () => {
    for (const message of [
      'Failed to fetch manifest: 404',
      'Failed to fetch assets/missing/header.h: 403',
      '/build/HorangFirmware.cpp:503:4: error: missing variable',
      'cc1plus failed: expected semicolon',
      'Firmware too large: 503 bytes',
    ]) expect(isRetryableCompilationNetworkError(new Error(message)), message).toBe(false)
  })

  it('retry classifier: ignores Worker stack-only network wording and invalid errors', () => {
    expect(isRetryableCompilationNetworkError(Object.assign(
      new Error('cc1plus failed: invalid C++ syntax'),
      { workerStack: 'Error: Failed to fetch manifest: 503' },
    ))).toBe(false)
    expect(isRetryableCompilationNetworkError(undefined)).toBe(false)
    expect(isRetryableCompilationNetworkError({ message: 'load failed' })).toBe(true)
  })

})

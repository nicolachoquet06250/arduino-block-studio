import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { compileInDiagnosticWorker } from 'cpp-compiler'

type Listener = (event: Record<string, unknown>) => void

class FakeWorker {
  static instances: FakeWorker[] = []
  listeners = new Map<string, Listener[]>()
  sent: unknown[] = []
  terminated = false
  constructor(readonly url: URL, readonly options: { type: string }) {
    FakeWorker.instances.push(this)
  }
  addEventListener(type: string, listener: Listener) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener])
  }
  postMessage(value: unknown) { this.sent.push(value) }
  terminate() { this.terminated = true }
  emit(type: string, event: Record<string, unknown>) {
    for (const listener of this.listeners.get(type) ?? []) listener(event)
  }
}

beforeEach(() => {
  FakeWorker.instances = []
  vi.stubGlobal('Worker', FakeWorker)
})
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('diagnostic Web Worker adapter', () => {
  it('compiler worker: forwards stage messages before returning the actual firmware result', async () => {
    const onLog = vi.fn()
    const promise = compileInDiagnosticWorker({
      source: 'void setup() {}',
      sensors: [],
      assetsBase: 'https://example.test/arduino-toolchain/',
      onLog,
    })
    const worker = FakeWorker.instances[0]!
    expect(worker.options.type).toBe('module')
    expect(worker.sent[0]).toEqual({
      source: 'void setup() {}', sensors: [],
      assetsBase: 'https://example.test/arduino-toolchain/',
    })
    worker.emit('message', { data: { type: 'progress', stage: 'module-import', message: 'Chargement de GCC' } })
    expect(onLog).toHaveBeenCalledWith('Chargement de GCC')
    const backendResult = { hex: ':00000001FF', stderr: [] }
    worker.emit('message', { data: { type: 'success', result: backendResult } })
    await expect(promise).resolves.toBe(backendResult)
    expect(worker.terminated).toBe(true)
  })

  it('compiler worker: preserves real C++ error output, stage and upstream stack', async () => {
    const promise = compileInDiagnosticWorker({ source: 'bad code', sensors: [] })
    const worker = FakeWorker.instances[0]!
    worker.emit('message', { data: { type: 'progress', stage: 'avr-toolchain', message: 'Compilation C++' } })
    worker.emit('message', { data: {
      type: 'error', stage: 'avr-toolchain',
      error: {
        message: 'cc1plus failed: /build/HorangFirmware.cpp:42:4: error: foo not declared',
        stack: 'Error: foo not declared\n    at runTool (firmware-builder.js:123)',
        diagnostics: ['Cause : GCC rejected source'],
      },
    } })
    await expect(promise).rejects.toMatchObject({
      name: 'ArduinoCompilerError', stage: 'avr-toolchain',
      message: expect.stringContaining('HorangFirmware.cpp:42:4'),
      workerStack: expect.stringContaining('firmware-builder.js:123'),
      diagnostics: ['Cause : GCC rejected source'],
    })
    expect(worker.terminated).toBe(true)
  })

  it('compiler worker: exposes browser script and location on an ErrorEvent', async () => {
    const promise = compileInDiagnosticWorker({ source: 'x', sensors: [] })
    const worker = FakeWorker.instances[0]!
    worker.emit('error', { message: 'Unexpected token', filename: 'worker.js', lineno: 31 })
    await expect(promise).rejects.toMatchObject({
      message: 'Unexpected token', filename: 'worker.js', line: 31,
    })
    expect(worker.terminated).toBe(true)
  })

  it('compiler worker: reports when browser hides a Worker error rather than claiming a C++ error', async () => {
    const promise = compileInDiagnosticWorker({ source: 'x', sensors: [] })
    const worker = FakeWorker.instances[0]!
    worker.emit('error', { message: '', filename: '' })
    await expect(promise).rejects.toThrow(/sans fournir de message/)
  })

  it('compiler worker: reports structured-clone errors explicitly', async () => {
    const promise = compileInDiagnosticWorker({ source: 'x', sensors: [] })
    const worker = FakeWorker.instances[0]!
    worker.emit('messageerror', {})
    await expect(promise).rejects.toThrow('messageerror')
    expect(worker.terminated).toBe(true)
  })

  it('compiler worker: rejects a Worker startup failure with its real exception', async () => {
    vi.stubGlobal('Worker', class { constructor() { throw new Error('CSP: worker-src blocked') } })
    await expect(compileInDiagnosticWorker({ source: 'x', sensors: [] }))
      .rejects.toMatchObject({ stage: 'worker-start', message: expect.stringContaining('worker-src blocked') })
  })

  it('compiler worker: terminates a hung Worker and reports the timeout accurately', async () => {
    vi.useFakeTimers()
    const promise = compileInDiagnosticWorker({ source: 'x', sensors: [], timeoutMs: 2000 })
    const worker = FakeWorker.instances[0]!
    const rejected = expect(promise).rejects.toMatchObject({
      stage: 'worker-start', message: expect.stringContaining('2 s'),
    })
    await vi.advanceTimersByTimeAsync(2000)
    await rejected
    expect(worker.terminated).toBe(true)
  })
})

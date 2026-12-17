import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCompilerStore } from '~/stores/compiler'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { useWorkspaceStore } from '~/stores/workspace'
import { useUiStore } from '~/stores/ui'
import { compileFirmware, downloadFirmware } from '~/services/firmwareCompiler'
import type { CompileOutput } from 'cpp-compiler'

vi.mock('~/services/firmwareCompiler', async (original) => {
  const actual = await original<typeof import('~/services/firmwareCompiler')>()
  return { ...actual, compileFirmware: vi.fn(), downloadFirmware: vi.fn() }
})
const compileMock = vi.mocked(compileFirmware)
const downloadMock = vi.mocked(downloadFirmware)
const firmware: CompileOutput = {
  board: 'arduino:avr:uno', hex: ':0100000000FF\n:00000001FF\n',
  bin: new Uint8Array([0]), baseAddress: 0, usedBytes: 1,
  flashLimitBytes: 32256, fitsTarget: true, durationMs: 15,
}

beforeEach(() => {
  setActivePinia(createPinia())
  useEditorAccessStore().setConnected('decouverte', false, 'Test')
  compileMock.mockReset()
  downloadMock.mockReset()
})
describe('compiler Pinia state and diagnostics', () => {
  it('compiler store: compiles the actual generated sketch without automatic downloads', async () => {
    const workspace = useWorkspaceStore()
    workspace.loadExample('blink')
    compileMock.mockResolvedValue(firmware)
    const compiler = useCompilerStore()
    await compiler.compile()
    expect(compileMock).toHaveBeenCalledWith(expect.stringContaining('void setup()'), expect.any(Function))
    expect(compiler.status).toBe('success')
    expect(compiler.open).toBe(true)
    expect(downloadMock).not.toHaveBeenCalled()
    expect(compiler.logs.some(line => line.includes('Flash : 1 / 32256'))).toBe(true)
    expect(useUiStore().notices.some(n => n.type === 'success')).toBe(true)
  })
  it('compiler store: shows backend diagnostics and does not download when compilation fails', async () => {
    compileMock.mockRejectedValue(new Error('cc1plus failed: invalid sketch.cpp:42'))
    const compiler = useCompilerStore()
    await compiler.compile()
    expect(compiler.status).toBe('error')
    expect(compiler.open).toBe(true)
    expect(compiler.logs.join('\n')).toContain('invalid sketch.cpp:42')
    expect(downloadMock).not.toHaveBeenCalled()
  })
  it('compiler store: ignores a duplicate compile action while a Worker is running', async () => {
    let complete!: (firmware: CompileOutput) => void
    compileMock.mockImplementation(() => new Promise(resolve => { complete = resolve }))
    const compiler = useCompilerStore()
    const pending = compiler.compile()
    await compiler.compile()
    expect(compiler.status).toBe('running')
    expect(compileMock).toHaveBeenCalledOnce()
    complete(firmware)
    await pending
    expect(compiler.status).toBe('success')
  })
  it('compiler store: refuses oversized output and preserves a safe, non-downloadable state', async () => {
    compileMock.mockResolvedValue({ ...firmware, fitsTarget: false })
    const compiler = useCompilerStore()
    await compiler.compile()
    expect(compiler.status).toBe('error')
    expect(compiler.result).toBeNull()
    expect(compiler.download('hex')).toBe(false)
    expect(downloadMock).not.toHaveBeenCalled()
  })
  it('compiler store: keeps manual downloads available and handles download errors', async () => {
    compileMock.mockResolvedValue(firmware)
    const compiler = useCompilerStore()
    await compiler.compile()
    expect(compiler.status).toBe('success')
    expect(downloadMock).not.toHaveBeenCalled()
    downloadMock.mockImplementationOnce(() => { throw new Error('Download permission denied') })
    expect(compiler.download('hex')).toBe(false)
    expect(compiler.logs.join('\n')).toContain('Download permission denied')
    expect(compiler.download('bin')).toBe(true)
    expect(downloadMock).toHaveBeenLastCalledWith(firmware, 'bin')
    compiler.close()
    expect(compiler.open).toBe(false)
  })

  it('compiler store: retries a transient fetch failure and resets logs after success', async () => {
    const workspace = useWorkspaceStore()
    workspace.loadExample('lcd_hello_world')
    compileMock.mockRejectedValueOnce(new Error('cc1plus setup failed: Failed to fetch /fs/sysroot/avr/include/avr/io.h: 503'))
      .mockResolvedValueOnce(firmware)
    const compiler = useCompilerStore()
    await compiler.compile()
    expect(compiler.status).toBe('error')
    expect(compiler.retryableNetworkError).toBe(true)
    expect(compiler.logs.join('\n')).toContain('avr/io.h: 503')
    await compiler.retry()
    expect(compileMock).toHaveBeenCalledTimes(2)
    expect(compiler.status).toBe('success')
    expect(compiler.retryableNetworkError).toBe(false)
    expect(compiler.logs.join('\n')).not.toContain('avr/io.h: 503')
    expect(compiler.download('hex')).toBe(true)
    await compiler.retry()
    expect(compileMock).toHaveBeenCalledTimes(2)
  })

  it('compiler store: refuses manual retry for permanent 404 and syntax failures', async () => {
    const compiler = useCompilerStore()
    compileMock.mockRejectedValueOnce(new Error('Failed to fetch manifest: 404'))
    await compiler.compile()
    expect(compiler.retryableNetworkError).toBe(false)
    await compiler.retry()
    expect(compileMock).toHaveBeenCalledTimes(1)
    compileMock.mockRejectedValueOnce(new Error('cc1plus failed: error: incompatible types'))
    await compiler.compile()
    expect(compiler.status).toBe('error')
    expect(compiler.retryableNetworkError).toBe(false)
    await compiler.retry()
    expect(compileMock).toHaveBeenCalledTimes(2)
  })

  it('compiler store: prevents duplicate retries while a new Worker is running', async () => {
    let complete!: (value: CompileOutput) => void
    compileMock.mockRejectedValueOnce(new Error('TypeError: Failed to fetch'))
      .mockImplementationOnce(() => new Promise(resolve => { complete = resolve }))
    const compiler = useCompilerStore()
    await compiler.compile()
    expect(compiler.retryableNetworkError).toBe(true)
    const pending = compiler.retry()
    expect(compiler.status).toBe('running')
    expect(compiler.retryableNetworkError).toBe(false)
    await compiler.retry()
    expect(compileMock).toHaveBeenCalledTimes(2)
    complete(firmware)
    await pending
    expect(compiler.status).toBe('success')
  })

})

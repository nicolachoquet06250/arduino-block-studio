import { describe, expect, it, vi } from 'vitest'
import { createToolchainAssetFetch } from '../../vendor/cpp-compiler/dist/toolchainAssetFetch.js'

const assets = 'https://example.github.io/arduino-block-studio/arduino-toolchain/'
const header = assets + 'assets/fs/sysroot/avr/include/avr/io.h'

describe('AVR sysroot network resilience', () => {
  it('AVR-FETCH-U01: retries a transient 503 then returns actual header bytes', async () => {
    const nativeFetch = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('Unavailable', { status: 503 }))
      .mockResolvedValueOnce(new Response('avr-register-definitions', { status: 200 }))
    const onRetry = vi.fn()
    const safeFetch = createToolchainAssetFetch(nativeFetch, {
      assetsBase: assets, retryDelay: async () => {}, onRetry,
    })
    const response = await safeFetch(header)
    expect(response.status).toBe(200)
    expect(await response.text()).toBe('avr-register-definitions')
    expect(nativeFetch).toHaveBeenCalledTimes(2)
    expect(onRetry).toHaveBeenCalledWith(header, 503, 1)
  })

  it('AVR-FETCH-U02: preserves permanent 404 without retrying or substituting files', async () => {
    const nativeFetch = vi.fn<typeof fetch>().mockResolvedValue(new Response('Missing', { status: 404 }))
    const safeFetch = createToolchainAssetFetch(nativeFetch, { assetsBase: assets })
    const result = await safeFetch(header)
    expect(result.status).toBe(404)
    expect(nativeFetch).toHaveBeenCalledOnce()
  })

  it('AVR-FETCH-U03: keeps the last 503 visible after retry budget is exhausted', async () => {
    const nativeFetch = vi.fn<typeof fetch>().mockResolvedValue(new Response('Unavailable', { status: 503 }))
    const safeFetch = createToolchainAssetFetch(nativeFetch, {
      assetsBase: assets, maxRetries: 2, retryDelay: async () => {},
    })
    const result = await safeFetch(header)
    expect(result.status).toBe(503)
    expect(nativeFetch).toHaveBeenCalledTimes(3)
  })

  it('AVR-FETCH-U04: bounds concurrent header downloads until response bodies are consumed', async () => {
    const inflight: Array<(response: Response) => void> = []
    let active = 0
    let peak = 0
    const nativeFetch = vi.fn<typeof fetch>().mockImplementation(async () => {
      active++
      peak = Math.max(peak, active)
      const response = await new Promise<Response>(resolve => { inflight.push(resolve) })
      active--
      return response
    })
    const safeFetch = createToolchainAssetFetch(nativeFetch, {
      assetsBase: assets, maxConcurrent: 3,
    })
    const pending = Array.from({ length: 10 }, (_, i) => safeFetch(header + '?file=' + i))
    await vi.waitFor(() => expect(inflight).toHaveLength(3))
    for (let i = 0; i < 10; i++) {
      inflight[i]!(new Response('content-' + i))
      await vi.waitFor(() => expect(nativeFetch).toHaveBeenCalledTimes(Math.min(10, i + 4)))
    }
    const all = await Promise.all(pending)
    expect(all).toHaveLength(10)
    expect(peak).toBeLessThanOrEqual(3)
    expect(await all[9]!.text()).toBe('content-9')
  })

  it('AVR-FETCH-U05: does not intercept Worker modules, WASM tools or unrelated URLs', async () => {
    const nativeFetch = vi.fn<typeof fetch>().mockResolvedValue(new Response('wasm'))
    const safeFetch = createToolchainAssetFetch(nativeFetch, { assetsBase: assets })
    const wasm = assets + 'tools/cc1plus.wasm'
    const unrelated = 'https://another.example/assets/file.h'
    await safeFetch(wasm)
    await safeFetch(unrelated)
    expect(nativeFetch).toHaveBeenNthCalledWith(1, wasm, undefined)
    expect(nativeFetch).toHaveBeenNthCalledWith(2, unrelated, undefined)
  })

  it('AVR-FETCH-U06: retries HTTP 429 and transient network failures but never aborts', async () => {
    const nativeFetch = vi.fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response('Rate limited', { status: 429 }))
      .mockResolvedValueOnce(new Response('ok'))
    const safeFetch = createToolchainAssetFetch(nativeFetch, { assetsBase: assets, retryDelay: async () => {} })
    expect(await (await safeFetch(header)).text()).toBe('ok')
    expect(nativeFetch).toHaveBeenCalledTimes(3)
    const abort = vi.fn<typeof fetch>().mockRejectedValue(Object.assign(new Error('Aborted'), { name: 'AbortError' }))
    await expect(createToolchainAssetFetch(abort, { assetsBase: assets })(header)).rejects.toHaveProperty('name', 'AbortError')
    expect(abort).toHaveBeenCalledOnce()
  })
})

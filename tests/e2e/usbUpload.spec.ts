import { test, expect, type Page } from '@playwright/test'

/**
 * Chromium Web Serial emulator speaking real Optiboot command framing.
 * It intentionally never touches a physical USB device in CI.
 */
async function injectUnoPort(page: Page, wrongSignature = false) {
  await page.addInitScript(({ badSignature }) => {
    const flash = new Uint8Array(32256).fill(255)
    let granted = false
    let wordAddress = 0
    let reader: ReadableStream<Uint8Array> | null = null
    let writer: WritableStream<Uint8Array> | null = null
    let rx: ReadableStreamDefaultController<Uint8Array> | null = null

    const port = {
      getInfo: () => ({ usbVendorId: 0x2341, usbProductId: 0x0043 }),
      async open({ baudRate }: { baudRate: number }) {
        if (baudRate !== 115200) throw new Error('Unexpected baud rate')
        reader = new ReadableStream<Uint8Array>({
          start(controller) { rx = controller },
        })
        writer = new WritableStream<Uint8Array>({
          write(value) {
            const bytes = Array.from(value)
            const cmd = bytes[0]
            const respond = (payload: number[] = []) => rx!.enqueue(Uint8Array.from([0x14, ...payload, 0x10]))
            if (cmd === 0x30) respond()
            else if (cmd === 0x75) respond(badSignature ? [0x1e, 0x94, 0x06] : [0x1e, 0x95, 0x0f])
            else if (cmd === 0x55) {
              wordAddress = (bytes[1]! + (bytes[2]! << 8)) * 2
              respond()
            } else if (cmd === 0x64) {
              const count = (bytes[1]! << 8) + bytes[2]!
              flash.set(bytes.slice(4, 4 + count), wordAddress)
              respond()
            } else if (cmd === 0x74) {
              const count = (bytes[1]! << 8) + bytes[2]!
              respond(Array.from(flash.slice(wordAddress, wordAddress + count)))
            } else if (cmd === 0x50 || cmd === 0x51) respond()
            else throw new Error('Unknown STK500 command')
          },
        })
      },
      async setSignals(_options: { dataTerminalReady?: boolean }) {},
      async close() { reader = null; writer = null },
      get readable() { return reader },
      get writable() { return writer },
    }
    const listeners = new Map<string, (event: Event) => void>()
    Object.defineProperty(navigator, 'serial', {
      configurable: true,
      value: {
        async getPorts() { return granted ? [port] : [] },
        async requestPort() {
          granted = true
          listeners.get('connect')?.(new Event('connect'))
          return port
        },
        addEventListener(type: string, listener: (event: Event) => void) {
          listeners.set(type, listener)
        },
        removeEventListener(type: string) { listeners.delete(type) },
      },
    })
  }, { badSignature: wrongSignature })
  await page.reload()
}

test('E2E-C05: authorized mock Arduino Uno is detected and Blink is programmed and verified using STK500v1', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'USB protocol is emulated once in desktop Chromium')
  test.setTimeout(180_000)
  await page.goto('/')
  await injectUnoPort(page)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  await download
  await expect(page.locator('#compilation-status')).toContainText('Compilation terminée', { timeout: 150_000 })
  await expect(page.locator('#btn-upload')).toBeDisabled()
  await page.locator('#usb-select-port').click()
  await expect(page.locator('#usb-device-status')).toContainText('Arduino Uno R3')
  await expect(page.locator('#btn-upload')).toBeEnabled()
  await page.locator('#btn-upload').click()
  await expect(page.locator('#usb-upload-logs')).toContainText('Installation terminée', { timeout: 60_000 })
  await expect(page.locator('#usb-upload-progress')).toHaveAttribute('value', '100')
  await expect(page.locator('#usb-upload-logs')).toContainText('pages vérifiées')
})

test('E2E-C06: stale firmware cannot be uploaded after editing the workspace', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'USB state validated once')
  test.setTimeout(180_000)
  await page.goto('/')
  await injectUnoPort(page)
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  await downloaded
  await expect(page.locator('#compilation-status')).toContainText('Compilation terminée', { timeout: 150_000 })
  await page.locator('#usb-select-port').click()
  await expect(page.locator('#btn-upload')).toBeEnabled()
  await page.getByRole('button', { name: 'Fermer la compilation' }).click()
  await page.locator('[data-trash-trigger]').click()
  await page.locator('#btn-usb').click()
  await expect(page.locator('#btn-upload')).toBeDisabled()
  await expect(page.locator('#arduino-usb-panel')).toContainText('Recompile-le avant de téléverser')
})

test('E2E-C07: wrong MCU signature is rejected without claiming a successful flash', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Hardware signature check validated once')
  test.setTimeout(180_000)
  await page.goto('/')
  await injectUnoPort(page, true)
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  await downloaded
  await expect(page.locator('#compilation-status')).toContainText('Compilation terminée', { timeout: 150_000 })
  await page.locator('#usb-select-port').click()
  await page.locator('#btn-upload').click()
  await expect(page.locator('#usb-upload-logs')).toContainText('Signature AVR non prise en charge', { timeout: 30_000 })
  await expect(page.locator('#arduino-usb-panel')).toContainText('Téléversement échoué')
})

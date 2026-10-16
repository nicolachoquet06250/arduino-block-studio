import { existsSync, cpSync, mkdirSync, rmSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'

const require = createRequire(import.meta.url)
const root = resolve(import.meta.dirname, '..')
const upstream = dirname(require.resolve('@horang-corp/avr-gcc-wasm/package.json'))
const target = join(root, 'public', 'arduino-toolchain')

for (const relativePath of [
  'tools/cc1plus.wasm', 'tools/avr-as.wasm', 'tools/avr-ld.wasm',
  'tools/avr-objcopy.wasm', 'assets/manifest.json',
]) {
  const source = join(upstream, relativePath)
  if (!existsSync(source) || statSync(source).size === 0) {
    throw new Error(`Compilateur AVR incomplet : ${relativePath} absent de @horang-corp/avr-gcc-wasm@0.2.0`)
  }
}

mkdirSync(target, { recursive: true })
for (const folder of ['tools', 'assets']) {
  const destination = join(target, folder)
  rmSync(destination, { recursive: true, force: true })
  cpSync(join(upstream, folder), destination, { recursive: true, force: true })
}
const notices = join(upstream, 'THIRD_PARTY_NOTICES.md')
if (existsSync(notices)) cpSync(notices, join(target, 'THIRD_PARTY_NOTICES.md'), { force: true })
console.log('Toolchain AVR WebAssembly disponible dans public/arduino-toolchain/ (exclu de Git).')

import { fileURLToPath, URL } from 'node:url'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { iwsdkDev } from '@iwsdk/vite-plugin-dev'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ command }) => ({
  root,
  plugins: [iwsdkDev()],
  // Match the 2D GitHub Pages project base; keep relative paths in the dev server.
  base: command === 'build' ? '/arduino-block-studio/vr/' : './',
  resolve: {
    alias: { '@': resolve(root, '../src') },
    dedupe: ['vue', 'pinia', 'three'],
  },
  server: {
    host: '0.0.0.0',
    fs: { allow: [resolve(root, '..')] },
  },
  build: {
    outDir: resolve(root, '../dist-vr'),
    emptyOutDir: true,
    target: 'esnext',
  },
  optimizeDeps: {
    exclude: ['@babylonjs/havok'],
    esbuildOptions: { target: 'esnext' },
  },
  esbuild: { target: 'esnext' },
}))

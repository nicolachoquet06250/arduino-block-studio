import { fileURLToPath, URL } from 'node:url'
import { defineConfig, configDefaults } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

// Vitest hors Nuxt : les alias reproduisent ceux de Nuxt 4
// (~ = app/, #shared = shared/, #imports = stub de test).
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./app', import.meta.url)),
      '#shared': fileURLToPath(new URL('./shared', import.meta.url)),
      '#imports': fileURLToPath(new URL('./tests/stubs/nuxt-imports.ts', import.meta.url)),
    },
  },
  // Dynamic imports inside the diagnostic Worker require an ES-module bundle.
  worker: { format: 'es' },
  test: {
    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
    environment: 'jsdom',
    globals: true,
    projects: [
      { extends: true, test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } },
      { extends: true, test: { name: 'components', include: ['tests/components/**/*.test.ts'], setupFiles: ['./tests/components/setup.ts'] } },
    ],
    clearMocks: true,
    css: false,
    coverage: {
      provider: 'v8',
      enabled: false,
      all: true,
      include: ['app/**/*.{ts,vue}', 'shared/**/*.ts'],
      exclude: ['app/plugins/**', 'app/app.vue', 'app/layouts/**'],
      clean: true,
      reportsDirectory: './coverage',
      reporter: ['text', 'html', 'lcov', 'json-summary'],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})

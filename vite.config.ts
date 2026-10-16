import { fileURLToPath, URL } from 'node:url'
import { defineConfig, configDefaults } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // GitHub Pages publishes this project under /arduino-block-studio/.
  base: '/arduino-block-studio/',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Dynamic imports inside the diagnostic Worker require an ES-module bundle.
  worker: { format: 'es' },
  test: {
    // Playwright specs must not be collected by Vitest.
    include: ['tests/unit/**/*.test.ts', 'tests/components/**/*.test.ts'],
    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/components/setup.ts'],
    clearMocks: true,
    css: false,
    coverage: {
      provider: 'v8',
      enabled: false,
      all: true,
      include: ['src/**/*.{ts,vue}'],
      exclude: ['src/main.ts', 'src/vite-env.d.ts', 'src/types/**'],
      clean: true,
      reportsDirectory: './coverage',
      reporter: ['text', 'html', 'lcov', 'json-summary'],
      // CI fails if any of the four quality indicators falls back below green.
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})

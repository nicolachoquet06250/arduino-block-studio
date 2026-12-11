import { fileURLToPath, URL } from 'node:url'
import { defineConfig, configDefaults } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { docsSocialMetadata, editorSocialMetadata, injectSocialMetadata, landingSocialMetadata, notFoundSocialMetadata, routeForDocsSource } from './src/services/socialMetadata'

/**
 * GitHub Pages cannot rewrite SPA URLs. Emit a real index.html for every Markdown
 * route so /arduino-block-studio/docs/** works even after a direct refresh.
 * The same applies to the editor: /arduino-block-studio/editor/ gets its own
 * static entrypoint, while the site root serves the landing page.
 */
function staticDocsRoutes() {
  const root = resolve('docs')
  const dist = resolve('dist')
  function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
      const path = join(dir, entry.name)
      return entry.isDirectory() ? walk(path) : entry.isFile() && entry.name.endsWith('.md') ? [path] : []
    })
  }
  return {
    name: 'static-docs-routes',
    apply: 'build' as const,
    closeBundle() {
      const htmlFile = join(dist, 'index.html')
      if (!existsSync(htmlFile)) throw new Error('Missing dist/index.html for documentation routes')
      const template = readFileSync(htmlFile, 'utf8')
      // The site root is the landing page; the editor lives under /editor/.
      writeFileSync(htmlFile, injectSocialMetadata(template, landingSocialMetadata()))
      mkdirSync(join(dist, 'editor'), { recursive: true })
      writeFileSync(join(dist, 'editor', 'index.html'), injectSocialMetadata(template, editorSocialMetadata()))
      const outputPaths = new Set<string>()
      for (const file of walk(root)) {
        const relativePath = relative(root, file).split(sep).join('/')
        const route = routeForDocsSource(relativePath)
        const output = join(dist, 'docs', route, 'index.html')
        if (outputPaths.has(output)) throw new Error('Duplicate docs route: ' + output)
        outputPaths.add(output)
        mkdirSync(dirname(output), { recursive: true })
        const metadata = docsSocialMetadata(relativePath, readFileSync(file, 'utf8'))
        writeFileSync(output, injectSocialMetadata(template, metadata))
      }
      // The fallback must not advertise the homepage as its canonical page.
      writeFileSync(join(dist, '404.html'), injectSocialMetadata(template, notFoundSocialMetadata()))
      if (!outputPaths.size) throw new Error('No documentation pages found')
      console.log('Generated ' + outputPaths.size + ' static /docs/* routes')
    },
  }
}

export default defineConfig({
  plugins: [vue(), staticDocsRoutes()],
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

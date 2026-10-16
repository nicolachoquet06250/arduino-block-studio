import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { blockDefinitions } from '@/data/blocks'

const root = resolve(process.cwd())
const docFolder = resolve(root, 'docs/blocks')
const open = (path: string) => readFileSync(resolve(root, path), 'utf8')

describe('documentation exhaustive des blocs', () => {
  it('UNIT-BLOCKDOC-01: every block has a navigable Markdown page with valid real screenshots and I/O', () => {
    const keys = Object.keys(blockDefinitions)
    expect(keys).toHaveLength(45)
    const pages = readdirSync(docFolder).filter(file => file.endsWith('.md') && file !== 'README.md')
    expect(pages.sort()).toEqual(keys.map(key => key + '.md').sort())
    const mainIndex = open('docs/README.md')
    const blockIndex = open('docs/blocks/README.md')
    const referenced = new Set<string>()
    for (const key of keys) {
      const page = open('docs/blocks/' + key + '.md')
      const def = blockDefinitions[key as keyof typeof blockDefinitions]
      expect(page).toContain('# ' + def.title)
      expect(page).toContain('**Catégorie :**')
      expect(page).toContain('## Description')
      expect(page).toContain('## Modes d\'utilisation')
      expect(page).toContain('**Entrées :**')
      expect(page).toContain('**Sortie :**')
      expect(mainIndex).toContain('(blocks/' + key + '.md)')
      expect(blockIndex).toContain('(./' + key + '.md)')
      const images = [...page.matchAll(/!\[[^\]]+\]\((images\/[^)]+\.png)\)/g)]
      expect(images.length, key + ' screenshots').toBeGreaterThanOrEqual(2)
      expect(images[0]?.[1]).toBe('images/' + key + '-palette.png')
      for (const [, relativeImage] of images) {
        const fullPath = resolve(docFolder, relativeImage!)
        expect(existsSync(fullPath), relativeImage).toBe(true)
        expect(statSync(fullPath).size, relativeImage).toBeGreaterThan(100)
        expect(readFileSync(fullPath).subarray(0, 8).equals(
          Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        ), relativeImage + ' has PNG signature').toBe(true)
        referenced.add(relativeImage!)
      }
    }
    expect(referenced.size).toBe(127)
    expect(readdirSync(resolve(docFolder, 'images')).filter(file => file.endsWith('.png'))).toHaveLength(127)
  })
})

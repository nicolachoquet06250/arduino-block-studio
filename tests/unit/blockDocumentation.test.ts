import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { blockDefinitions, categories, categoryFamilies } from '#shared/data/blocks'

const root = resolve(process.cwd())
const docFolder = resolve(root, 'docs/blocks')
const open = (path: string) => readFileSync(resolve(root, path), 'utf8')
interface FamilyDoc { key: string; label: string; slug: string }
interface CategoryDoc { key: string; label: string; family: string; slug: string }
interface BlockDoc { path: string; category: string; family: string; title: string }
interface DocumentationManifest {
  version: number
  families: FamilyDoc[]
  categories: CategoryDoc[]
  blocks: Record<string, BlockDoc>
}
const manifest = JSON.parse(open('scripts/block-doc-paths.json')) as DocumentationManifest
const slug = (value: string) => value.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' et ')
  .replace(/\+/g, ' plus ').replace(/[−–-]/g, ' ')
  .replace(/×/g, ' multiplication ').replace(/÷/g, ' division ')
  .replace(/%/g, ' pourcent ').replace(/²/g, '2').replace(/\|/g, ' ou ')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').replace(/-+/g, '-')

describe('documentation exhaustive des blocs', () => {
  it('UNIT-BLOCKDOC-01: every block has a navigable Markdown page with valid real screenshots and I/O', () => {
    const keys = Object.keys(blockDefinitions)
    expect(keys).toHaveLength(75)
    expect(Object.keys(manifest.blocks).sort()).toEqual(keys.sort())
    expect(manifest.families).toHaveLength(5)
    expect(manifest.categories).toHaveLength(20)
    expect(manifest.families.map(item => item.key)).toEqual(categoryFamilies.map(item => item.key))
    expect(manifest.categories.map(item => item.key)).toEqual(categories.map(item => item.key))
    const mainIndex = open('docs/README.md')
    const blockIndex = open('docs/blocks/README.md')
    const allImages = new Set<string>()
    const allDocs = new Set<string>()
    const allCategoryImages = new Set<string>()
    const assertRelativeLinks = (filename: string) => {
      const markdown = readFileSync(filename, 'utf8')
      for (const match of markdown.matchAll(/\]\(([^)]+)\)/g)) {
        const target = match[1]!.split(/[?#]/)[0]!
        if (!target || /^(https?:|mailto:|data:|\/\/)/.test(target)) continue
        const resolved = resolve(dirname(filename), target)
        expect(existsSync(resolved), filename + ' -> ' + target).toBe(true)
      }
    }

    for (const family of manifest.families) {
      const definition = categoryFamilies.find(item => item.key === family.key)
      expect(family.label).toBe(definition?.label)
      expect(family.slug).toBe(slug(family.label))
      const index = resolve(docFolder, family.slug, 'README.md')
      expect(existsSync(index)).toBe(true)
      assertRelativeLinks(index)
    }

    for (const category of manifest.categories) {
      const definition = categories.find(item => item.key === category.key)
      expect(category.label).toBe(definition?.label)
      expect(category.family).toBe(definition?.family)
      expect(category.slug).toBe(slug(category.label))
      const family = manifest.families.find(item => item.key === category.family)!
      const categoryDirectory = resolve(docFolder, family.slug, category.slug)
      expect(existsSync(categoryDirectory)).toBe(true)
      assertRelativeLinks(resolve(categoryDirectory, 'README.md'))
      const pngFolder = resolve(categoryDirectory, 'images')
      expect(existsSync(pngFolder)).toBe(true)
      for (const name of readdirSync(pngFolder).filter(name => name.endsWith('.png'))) {
        allCategoryImages.add(resolve(pngFolder, name))
      }
      const markdownFiles = readdirSync(categoryDirectory).filter(name =>
        name.endsWith('.md') && name !== 'README.md')
      for (const name of markdownFiles) allDocs.add(resolve(categoryDirectory, name))
    }

    for (const key of keys) {
      const info = manifest.blocks[key]!
      const definition = blockDefinitions[key as keyof typeof blockDefinitions]
      const category = manifest.categories.find(item => item.key === definition.category)!
      const family = manifest.families.find(item => item.key === category.family)!
      expect(info.category).toBe(definition.category)
      expect(info.family).toBe(category.family)
      expect(info.title).toBe(definition.title)
      expect(info.path).toBe(
        family.slug + '/' + category.slug + '/' + slug(info.title) + '.md')
      const filename = resolve(docFolder, info.path)
      expect(existsSync(filename), filename).toBe(true)
      const page = readFileSync(filename, 'utf8')
      expect(page).toContain('# ' + definition.title)
      expect(page).toContain('**Famille :** ' + family.label)
      expect(page).toContain('**Catégorie :** ' + category.label)
      expect(page).toContain('## Description')
      expect(page).toContain('## Modes d\'utilisation')
      expect(page).toContain('**Entrées :**')
      expect(page).toContain('**Sortie :**')
      expect(mainIndex).toContain('(blocks/' + info.path + ')')
      expect(blockIndex).toContain('(' + info.path + ')')
      const images = [...page.matchAll(/!\[[^\]]+\]\((images\/[^)]+\.png)\)/g)]
      expect(images.length, key + ' screenshots').toBeGreaterThanOrEqual(2)
      expect(images[0]?.[1]).toBe('images/' + key + '-palette.png')
      for (const [, relativeImage] of images) {
        const image = resolve(dirname(filename), relativeImage!)
        expect(existsSync(image), image).toBe(true)
        expect(statSync(image).size, image).toBeGreaterThan(100)
        expect(readFileSync(image).subarray(0, 8).equals(
          Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        ), image + ' has PNG signature').toBe(true)
        allImages.add(image)
      }
      assertRelativeLinks(filename)
    }
    expect(allDocs.size).toBe(75)
    expect(allImages.size).toBe(279)
    expect(allCategoryImages.size).toBe(279)
    expect([...allCategoryImages].sort()).toEqual([...allImages].sort())
    expect(readdirSync(docFolder).filter(name => name.endsWith('.md'))).toEqual(['README.md'])
    expect(existsSync(resolve(docFolder, 'images'))).toBe(false)
    const captureScript = open('scripts/capture-block-docs.mjs')
    expect(captureScript).toContain("join(imageDir, key + '-palette.png')")
    expect(captureScript).toContain('join(imageDir, variant.file)')
    expect(captureScript).not.toContain("const imageDir = join(root, 'images')")
    assertRelativeLinks(resolve(docFolder, 'README.md'))
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { blockDefinitions } from '#shared/data/blocks'
import { generateArduinoCode } from '~/services/arduinoCode'
import { builtinType, makeBuiltin, isValueBlockKey } from '~/services/builtins'
import { useWorkspaceStore } from '~/stores/workspace'
import { useSimulatorStore } from '~/stores/simulator'
import type { Block, BlockKey } from '#shared/types/blocks'

beforeEach(() => setActivePinia(createPinia()))

const lcdKeys = [
  'lcd_value', 'lcd_format', 'lcd_glyph', 'lcd_progress', 'lcd_menu',
  'lcd_page', 'lcd_scroll', 'lcd_cursor', 'lcd_region', 'lcd_indicator',
] as const

function block(key: BlockKey, fields: Block['fields']): Block {
  return { id:'test_'+key, key, parentId:null, fields, children:[] }
}

describe('dix blocs LCD avancés', () => {
  it('LCD-UNIT-01: ten LCD definitions expose every requested mode and are palette-compatible', () => {
    expect(lcdKeys).toHaveLength(10)
    for (const key of lcdKeys) {
      const definition = blockDefinitions[key]
      const expected = {
        lcd_value: 'lcd_text', lcd_format: 'lcd_text', lcd_glyph: 'lcd_custom',
        lcd_progress: 'lcd_widgets', lcd_menu: 'lcd_widgets', lcd_page: 'lcd_widgets',
        lcd_scroll: 'lcd_text', lcd_cursor: 'lcd_custom', lcd_region: 'lcd_text',
        lcd_indicator: 'lcd_widgets',
      } as const
      expect(definition.category).toBe(expected[key])
      expect(definition.fields?.find(f => f.name === 'mode')?.options?.length).toBeGreaterThanOrEqual(3)
      expect(definition.color).toBe('matrix')
    }
  })

  it('LCD-UNIT-02: each LCD mode emits native HD44780 commands without ignored placeholders', () => {
    const w = useWorkspaceStore()
    w.addBlock('lcd_i2c', { mode: 'begin', columns: 16, address: 39 })
    for (const key of lcdKeys) {
      for (const mode of blockDefinitions[key].fields?.find(f => f.name === 'mode')?.options ?? []) {
        w.addBlock(key, { mode })
      }
    }
    const generated = generateArduinoCode(w.blocks)
    expect(generated).toContain('#include <Wire.h>')
    for (const name of [
      'ab_lcdPrintString', 'ab_lcdFormatText', 'ab_lcdGlyphDefine', 'ab_lcdProgress',
      'ab_lcdMenuDefine', 'ab_lcdMenuStep', 'ab_lcdMenuSelect', 'ab_lcdPageDefine',
      'ab_lcdPageShow', 'ab_lcdPageStep', 'ab_lcdScrollStart', 'ab_lcdScrollTick',
      'ab_lcdRegion', 'ab_lcdIndicator', 'ab_lcdCommand(0x0F)',
    ]) expect(generated).toContain(name)
    expect(generated).toContain('const uint8_t ab_lcdGlyph_')
    expect(generated).not.toContain('// Bloc LCD inconnu')
  })

  it('LCD-UNIT-03: numerical LCD values, text formatting and progress render in the virtual LCD', () => {
    const sim = useSimulatorStore()
    sim.execute(block('lcd_i2c',{ mode:'begin', columns: 20, address:39 }))
    expect(sim.lcdColumns).toBe(20)
    sim.execute(block('lcd_value',{ mode:'label', label:'T:', value:24 }))
    expect(sim.lcdCells[0]).toMatch(/^T:24/)
    sim.execute(block('lcd_i2c',{ mode:'cursor', column:0, row:1 }))
    sim.execute(block('lcd_value',{ mode:'percent', value:72 }))
    expect(sim.lcdCells[1]).toMatch(/^72%/)
    sim.execute(block('lcd_i2c',{ mode:'clear' }))
    sim.execute(block('lcd_format',{ mode:'right', width:8, text:'Test', fill:'.' }))
    expect(sim.lcdCells[0]).toMatch(/^\.\.\.\.Test/)
    sim.execute(block('lcd_i2c',{ mode:'clear' }))
    sim.execute(block('lcd_progress',{ mode:'ratio', width:10, value:3, maximum:5 }))
    expect(sim.lcdCells[0]).toMatch(/^██████/)
    sim.execute(block('lcd_value',{ mode:'boolean', value:1 }))
    sim.execute(block('lcd_value',{ mode:'integer', value:28.4 }))
    sim.execute(block('lcd_value',{ mode:'decimal', value:3.141, precision:2 }))
    expect(sim.lcdText).toContain('VRAI283.14')
  })

  it('LCD-UNIT-04: LCD menus and pages expose integer expression values and preserve navigation state', () => {
    const sim = useSimulatorStore()
    const w = useWorkspaceStore()
    sim.execute(block('lcd_menu',{ mode:'define', entries:'Accueil|Météo|Réglages' }))
    sim.execute(block('lcd_menu',{ mode:'next' }))
    expect(sim.lcdMenuIndex).toBe(1)
    sim.execute(block('lcd_menu',{ mode:'previous' }))
    expect(sim.lcdMenuIndex).toBe(0)
    sim.execute(block('lcd_menu',{ mode:'select' }))
    expect(sim.lcdCells[1]).toContain('OK: Accueil')
    sim.execute(block('lcd_page',{ mode:'define', entries:'Bienvenue|Mesures|État' }))
    sim.execute(block('lcd_page',{ mode:'show', index:2 }))
    expect(sim.lcdPageIndex).toBe(2)
    sim.execute(block('lcd_page',{ mode:'next' }))
    expect(sim.lcdPageIndex).toBe(0)
    sim.execute(block('lcd_page',{ mode:'previous' }))
    expect(sim.lcdPageIndex).toBe(2)
    expect(isValueBlockKey('lcd_menu')).toBe(true)
    expect(isValueBlockKey('lcd_page')).toBe(true)
    for (const key of ['lcd_menu','lcd_page'] as const) {
      const builtin=makeBuiltin(key)
      expect(builtinType(builtin)).toBe('int')
      expect(sim.readNumber(builtin)).toBe(key === 'lcd_menu' ? 0 : 2)
    }
    const variable=w.addBlock('variable',{ mode:'init', dataType:'int', name:'choix', value:0 })!
    expect(w.setBuiltinField(variable,'value',[],makeBuiltin('lcd_menu'))).toBe(true)
    expect(generateArduinoCode(w.blocks)).toContain('ab_lcdMenuIndex')
  })

  it('LCD-UNIT-05: LCD glyphs, scroll, zones, cursor and indicators change observable simulator state', () => {
    const sim=useSimulatorStore()
    sim.execute(block('lcd_i2c',{mode:'begin', columns:16}))
    sim.execute(block('lcd_glyph',{mode:'define', slot:2, grid:Array(64).fill(1)}))
    expect(sim.lcdGlyphs[2]).toEqual(Array(8).fill(31))
    sim.execute(block('lcd_glyph',{mode:'modify', slot:2, grid:Array(64).fill(0)}))
    expect(sim.lcdGlyphs[2]).toEqual(Array(8).fill(0))
    sim.execute(block('lcd_glyph',{mode:'show', slot:2}))
    expect(sim.lcdCells[0]).toContain('▦')
    sim.execute(block('lcd_region',{mode:'write_line',row:0,text:'Progrès'}))
    sim.execute(block('lcd_region',{mode:'replace',row:0,column:0,text:'OK',width:2}))
    expect(sim.lcdCells[0]).toMatch(/^OK/)
    sim.execute(block('lcd_region',{mode:'update_if_changed',row:0,column:0,text:'OK'}))
    sim.execute(block('lcd_region',{mode:'clear_line',row:0}))
    expect(sim.lcdCells[0]).toBe(' '.repeat(16))
    sim.execute(block('lcd_indicator',{mode:'battery',value:50,row:0,column:0}))
    expect(sim.lcdCells[0]).toContain('BAT[##--]')
    for(const mode of ['signal','boolean','alert','temperature']) {
      sim.execute(block('lcd_indicator',{mode,value:1,row:0,column:0}))
    }
    expect(sim.lcdCells[0]).toContain('T:1C')
    for (const mode of ['show','solid','blink','hide']) sim.execute(block('lcd_cursor',{mode}))
    expect(sim.lcdCursorMode).toBe('hide')
    sim.execute(block('lcd_scroll',{mode:'auto',text:'Texte long', interval:50}))
    expect(sim.lcdScrollState).toBe('running')
    sim.execute(block('lcd_scroll',{mode:'pause'}))
    expect(sim.lcdScrollState).toBe('paused')
    sim.execute(block('lcd_scroll',{mode:'left'}))
    sim.execute(block('lcd_scroll',{mode:'right'}))
    sim.execute(block('lcd_scroll',{mode:'stop'}))
    expect(sim.lcdScrollState).toBe('stopped')
  })

  it('LCD-UNIT-06: strings are escaped and all advanced blocks can be used without explicit setup', () => {
    const w=useWorkspaceStore()
    for (const key of lcdKeys) w.addBlock(key)
    const code=generateArduinoCode(w.blocks)
    expect(code).toContain('void ab_lcdBegin')
    expect(code).toContain('void loop()')
    expect(code).toContain('ab_lcdScrollTick();')
    w.addBlock('lcd_format',{mode:'pad',text:'quote" \\ test'})
    const escaped=generateArduinoCode(w.blocks)
    expect(escaped).toContain('quote\\" \\\\ test')
    expect(escaped).not.toContain('quote" \\ test')
  })
})

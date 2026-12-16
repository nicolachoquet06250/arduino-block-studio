/** LCD advanced code generators for the Arduino Uno HD44780 over PCF8574. */
export const lcdAdvancedHelpers: string = "// LCD HD44780 advanced helpers. One controller and one logical menu/page set.\nstatic String ab_lcdMenuItems[8], ab_lcdPageItems[8];\nstatic uint8_t ab_lcdMenuCount = 0, ab_lcdMenuIndex = 0;\nstatic uint8_t ab_lcdPageCount = 0, ab_lcdPageIndex = 0;\nstatic bool ab_lcdScrollEnabled = false, ab_lcdScrollPaused = false;\nstatic String ab_lcdScrollText = \"\";\nstatic unsigned long ab_lcdScrollAt = 0, ab_lcdScrollInterval = 300;\nstatic String ab_lcdRegionLast = \"\";\nstatic uint8_t ab_lcdRegionRow = 255, ab_lcdRegionColumn = 255;\nvoid ab_lcdPrintString(const String& text) { ab_lcdPrint(text.c_str()); }\nString ab_lcdFormatText(String text, uint8_t mode, uint8_t width, char fill) {\n  width = constrain((int)width, 1, 20);\n  if (text.length() > width) text.remove(width);\n  if (mode == 4) return text;\n  const int gap = width - (int)text.length();\n  const int left = mode == 1 ? gap / 2 : mode == 2 ? gap : 0;\n  String out = \"\";\n  for (int i = 0; i < left; ++i) out += fill;\n  out += text;\n  for (int i = left; i < gap; ++i) out += fill;\n  return out;\n}\nvoid ab_lcdProgress(int value, int maximum, uint8_t width, uint8_t mode) {\n  width = constrain((int)width, 1, 20);\n  const int filled = mode == 2 ? (int)((millis() / 250UL) % (width + 1)) :\n    mode == 3 ? 0 : constrain((long)value * width / (mode == 0 ? 100L : max(1L, (long)maximum)), 0L, (long)width);\n  for (int i = 0; i < width; ++i) ab_lcdByte(i < filled ? (uint8_t)255 : (uint8_t)' ', 1);\n}\nuint8_t ab_lcdSplit(const String& input, String* target) {\n  uint8_t count = 0;\n  int start = 0;\n  while (count < 8) {\n    const int end = input.indexOf('|', start);\n    target[count++] = end < 0 ? input.substring(start) : input.substring(start, end);\n    if (end < 0) break;\n    start = end + 1;\n  }\n  return count;\n}\nvoid ab_lcdMenuDraw() {\n  if (!ab_lcdMenuCount) return;\n  ab_lcdCursor(0, 0);\n  ab_lcdPrintString(ab_lcdFormatText(ab_lcdMenuItems[ab_lcdMenuIndex], 0, ab_lcdColumns, ' '));\n  ab_lcdCursor(0, 1);\n  ab_lcdPrintString(ab_lcdFormatText(String(\"> \") + ab_lcdMenuItems[ab_lcdMenuIndex], 0, ab_lcdColumns, ' '));\n}\nvoid ab_lcdMenuDefine(const String& entries) {\n  ab_lcdMenuCount = ab_lcdSplit(entries, ab_lcdMenuItems);\n  ab_lcdMenuIndex = 0;\n  ab_lcdMenuDraw();\n}\nvoid ab_lcdMenuStep(int8_t direction) {\n  if (!ab_lcdMenuCount) return;\n  ab_lcdMenuIndex = (ab_lcdMenuIndex + ab_lcdMenuCount + direction) % ab_lcdMenuCount;\n  ab_lcdMenuDraw();\n}\nvoid ab_lcdMenuSelect() {\n  if (!ab_lcdMenuCount) return;\n  ab_lcdCursor(0, 1);\n  ab_lcdPrintString(ab_lcdFormatText(String(\"OK: \") + ab_lcdMenuItems[ab_lcdMenuIndex], 0, ab_lcdColumns, ' '));\n}\nvoid ab_lcdPageDraw() {\n  if (!ab_lcdPageCount) return;\n  ab_lcdCommand(0x01);\n  delayMicroseconds(2000);\n  ab_lcdCursor(0, 0);\n  ab_lcdPrintString(ab_lcdPageItems[ab_lcdPageIndex]);\n}\nvoid ab_lcdPageDefine(const String& entries) {\n  ab_lcdPageCount = ab_lcdSplit(entries, ab_lcdPageItems);\n  ab_lcdPageIndex = 0;\n  ab_lcdPageDraw();\n}\nvoid ab_lcdPageShow(int value) {\n  if (!ab_lcdPageCount) return;\n  ab_lcdPageIndex = constrain(value, 0, (int)ab_lcdPageCount - 1);\n  ab_lcdPageDraw();\n}\nvoid ab_lcdPageStep(int8_t direction) {\n  if (!ab_lcdPageCount) return;\n  ab_lcdPageIndex = (ab_lcdPageIndex + ab_lcdPageCount + direction) % ab_lcdPageCount;\n  ab_lcdPageDraw();\n}\nvoid ab_lcdScrollStart(const String& text, unsigned long interval) {\n  interval = constrain(interval, 50UL, 10000UL);\n  if (ab_lcdScrollEnabled && !ab_lcdScrollPaused && ab_lcdScrollText == text && ab_lcdScrollInterval == interval) return;\n  ab_lcdScrollText = text;\n  ab_lcdCommand(0x01);\n  delayMicroseconds(2000);\n  ab_lcdCursor(0, 0);\n  ab_lcdPrintString(text);\n  ab_lcdScrollInterval = interval;\n  ab_lcdScrollAt = millis();\n  ab_lcdScrollEnabled = true;\n  ab_lcdScrollPaused = false;\n}\nvoid ab_lcdScrollTick() {\n  if (!ab_lcdScrollEnabled || ab_lcdScrollPaused) return;\n  const unsigned long now = millis();\n  if ((unsigned long)(now - ab_lcdScrollAt) < ab_lcdScrollInterval) return;\n  ab_lcdScrollAt = now;\n  ab_lcdCommand(0x18);\n}\nvoid ab_lcdScrollStop() {\n  ab_lcdScrollEnabled = false;\n  ab_lcdScrollPaused = false;\n  ab_lcdCommand(0x02);\n  delayMicroseconds(2000);\n}\nvoid ab_lcdGlyphDefine(uint8_t slot, const uint8_t rows[8]) {\n  slot &= 7;\n  ab_lcdCommand(0x40 | (slot << 3));\n  for (uint8_t i = 0; i < 8; ++i) ab_lcdByte(rows[i] & 0x1F, 1);\n  ab_lcdCommand(0x80);\n}\nvoid ab_lcdRegion(uint8_t mode, uint8_t row, uint8_t column, const String& text, uint8_t width) {\n  row = constrain((int)row, 0, 3);\n  if (mode <= 1) column = 0;\n  column = constrain((int)column, 0, (int)ab_lcdColumns - 1);\n  width = mode <= 1 ? ab_lcdColumns : constrain((int)width, 1, (int)ab_lcdColumns - column);\n  String output = mode == 1 ? \"\" : text;\n  if (mode != 3) output = ab_lcdFormatText(output, 0, width, ' ');\n  if (mode == 3 && ab_lcdRegionRow == row && ab_lcdRegionColumn == column && ab_lcdRegionLast == output) return;\n  ab_lcdRegionRow = row; ab_lcdRegionColumn = column; ab_lcdRegionLast = output;\n  ab_lcdCursor(column, row);\n  ab_lcdPrintString(output);\n}\nvoid ab_lcdIndicator(uint8_t mode, int value) {\n  if (mode <= 1) {\n    const uint8_t level = constrain((long)value, 0L, 100L) / 25;\n    ab_lcdPrint(mode == 0 ? \"BAT[\" : \"SIG[\");\n    for (uint8_t i = 0; i < 4; ++i) ab_lcdByte(i < level ? '#' : '-', 1);\n    ab_lcdPrint(\"]\");\n  } else if (mode == 2) ab_lcdPrint(value ? \"ON\" : \"OFF\");\n  else if (mode == 3) ab_lcdPrint(value ? \"!\" : \"OK\");\n  else { ab_lcdPrint(\"T:\"); ab_lcdPrintString(String(value)); ab_lcdPrint(\"C\"); }\n}"

import { isFieldBuiltin, isFieldFunctionCall, isFieldOperation, isFieldParameterReference, isFieldReference } from '#shared/types/blocks'
import { normalizeGrid } from '#shared/data/matrixPatterns'
import type { Block, FieldValue } from '#shared/types/blocks'

/** Advanced LCD blocks produce real PCF8574/HD44780 operations, not comments. */
export function emitLcdBlock(block: Block, expr: (value: FieldValue | undefined) => string): string[] {
  const f = block.fields
  const mode = String(f.mode ?? '')
  const numeric = (name: string) => '(' + expr(f[name]) + ')'
  const bounded = (name: string, min: number, max: number) =>
    'constrain((int)' + numeric(name) + ', ' + min + ', ' + max + ')'
  const text = (name: string) => {
    const value = f[name]
    return isFieldReference(value) || isFieldOperation(value) || isFieldParameterReference(value) ||
      isFieldFunctionCall(value) || isFieldBuiltin(value)
      ? 'String(' + expr(value) + ')' : JSON.stringify(String(value ?? ''))
  }
  const print = (value: string) => ['ab_lcdPrintString(' + value + ');']
  switch (block.key) {
    case 'lcd_value': {
      const v = numeric('value')
      if (mode === 'boolean') return print('String((' + v + ') ? "VRAI" : "FAUX")')
      if (mode === 'integer') return print('String((long)' + v + ')')
      if (mode === 'percent') return print('String((int)constrain(' + v + ', 0, 100)) + "%"')
      if (mode === 'label') return print(text('label') + ' + String(' + v + ')')
      return print('String((float)' + v + ', ' + bounded('precision', 0, 6) + ')')
    }
    case 'lcd_format': {
      const modes = ['left','center','right','pad','truncate']
      const id = Math.max(0, modes.indexOf(mode))
      const fill = 'String(' + text('fill') + ')'
      return print('ab_lcdFormatText(' + text('text') + ', ' + id + ', ' + bounded('width', 1, 20) +
        ', (' + fill + ').length() ? (' + fill + ')[0] : \' \')')
    }
    case 'lcd_glyph': {
      const slot = bounded('slot', 0, 7)
      if (mode === 'show') return ['ab_lcdByte((uint8_t)' + slot + ', 1);']
      const grid = normalizeGrid(f.grid)
      const rows = Array.from({length:8}, (_,row) =>
        grid.slice(row * 8, row * 8 + 5).reduce((bits, val) => (bits << 1) | (val ? 1 : 0), 0))
      const name = 'ab_lcdGlyph_' + block.id.replace(/[^a-zA-Z0-9_]/g, '_')
      return ['{ const uint8_t ' + name + '[8] = {' + rows.join(', ') + '}; ab_lcdGlyphDefine((uint8_t)' + slot +
        ', ' + name + '); }']
    }
    case 'lcd_progress': {
      const codes: Record<string, number> = { percent:0, ratio:1, indeterminate:2, clear:3 }
      return ['ab_lcdProgress((int)' + numeric('value') + ', (int)' + numeric('maximum') + ', ' +
        bounded('width',1,20) + ', ' + (codes[mode] ?? 0) + ');']
    }
    case 'lcd_menu':
      if (mode === 'define') return ['ab_lcdMenuDefine(' + text('entries') + ');']
      if (mode === 'next') return ['ab_lcdMenuStep(1);']
      if (mode === 'previous') return ['ab_lcdMenuStep(-1);']
      if (mode === 'select') return ['ab_lcdMenuSelect();']
      return []
    case 'lcd_page':
      if (mode === 'define') return ['ab_lcdPageDefine(' + text('entries') + ');']
      if (mode === 'show') return ['ab_lcdPageShow((int)' + numeric('index') + ');']
      if (mode === 'next') return ['ab_lcdPageStep(1);']
      if (mode === 'previous') return ['ab_lcdPageStep(-1);']
      return []
    case 'lcd_scroll':
      if (mode === 'left') return ['ab_lcdCommand(0x18);']
      if (mode === 'right') return ['ab_lcdCommand(0x1C);']
      if (mode === 'auto') return ['ab_lcdScrollStart(' + text('text') + ', (unsigned long)' +
        bounded('interval',50,10000) + ');']
      if (mode === 'pause') return ['ab_lcdScrollPaused = true;']
      return ['ab_lcdScrollStop();']
    case 'lcd_cursor': {
      const command: Record<string, string> = { show:'0x0E', hide:'0x0C', blink:'0x0F', solid:'0x0E' }
      return ['ab_lcdCommand(' + (command[mode] ?? '0x0E') + ');']
    }
    case 'lcd_region': {
      const codes: Record<string, number> = { write_line:0, clear_line:1, replace:2, update_if_changed:3 }
      return ['ab_lcdRegion(' + (codes[mode] ?? 0) + ', (uint8_t)' + bounded('row',0,3) +
        ', (uint8_t)' + bounded('column',0,19) + ', ' + text('text') +
        ', (uint8_t)' + bounded('width',1,20) + ');']
    }
    case 'lcd_indicator': {
      const codes: Record<string, number> = { battery:0, signal:1, boolean:2, alert:3, temperature:4 }
      return ['ab_lcdCursor((uint8_t)' + bounded('column',0,19) + ', (uint8_t)' +
        bounded('row',0,3) + ');', 'ab_lcdIndicator(' + (codes[mode] ?? 0) +
        ', (int)' + numeric('value') + ');']
    }
    default: return []
  }
}

import { isFieldReference } from '#shared/types/blocks'
import type { Block, BlockKey, BuiltinKey, FieldBuiltin, FieldValue, ParameterDataType } from '#shared/types/blocks'
import { matrixPatterns } from '#shared/data/matrixPatterns'

/**
 * Import d'un sketch `.ino` vers des blocs (SPEC-66).
 *
 * Parser récursif-descent écrit en TypeScript pour le sous-ensemble Arduino
 * défini par SPEC-66 (ADR-0021 : aucune nouvelle dépendance). Fonction pure :
 * `parseIno(source)` ne touche ni au store ni au réseau.
 *
 * Règles appliquées ici (et confirmées par l'implémentation) :
 * - Les champs de premier niveau du store acceptent des valeurs hors des
 *   options de la palette (`updateField` ne valide les options que pour les
 *   arguments de builtins) : une broche ou un débit hors options est donc
 *   conservé dans le bloc avec un avertissement, jamais rejeté.
 * - Les arguments de builtins (`analogRead`, `digitalRead`, …) sont en
 *   revanche validés strictement contre les options : hors options, la ligne
 *   est non traduisible.
 * - Les littéraux numériques sont contextuels (voir `acceptsLiteralForType`
 *   dans `src/services/valueTypes.ts`) : un littéral entier s'adapte à tout
 *   type entier, un littéral décimal à `float`/`double`, `0`/`1` à `bool`.
 *   Une référence de variable ou un appel de fonction doit en revanche avoir
 *   exactement le type attendu (SPEC-46).
 */

export const INO_MAX_SIZE_BYTES = 2 * 1024 * 1024
export const INO_MAX_SIZE_LABEL = '2 Mo'

export interface InoImportUntranslated { line: number; source: string; reason: string }
export interface InoImportWarning { line: number; message: string }
export interface InoImportResult {
  blocks: Block[]
  translatedCount: number
  untranslated: InoImportUntranslated[]
  warnings: InoImportWarning[]
  /** En-têtes `#include` rencontrés, dans l'ordre du fichier. */
  libraries: string[]
  /** Mentions informatives (helpers générés ignorés, appels de colle). */
  info: string[]
  /** Erreur bloquante : aucun projet ne doit être créé. */
  error?: string
}

const ARDUINO_TYPES = ['bool', 'byte', 'char', 'short', 'unsigned short', 'int', 'unsigned int', 'long', 'unsigned long', 'float', 'double'] as const
const TYPE_SET = new Set<string>(ARDUINO_TYPES)
const RESERVED = new Set(['alignas', 'alignof', 'and', 'and_eq', 'asm', 'auto', 'bitand', 'bitor', 'bool', 'break', 'case', 'catch', 'char', 'char8_t', 'char16_t', 'char32_t', 'class', 'compl', 'concept', 'const', 'consteval', 'constexpr', 'constinit', 'continue', 'co_await', 'co_return', 'co_yield', 'decltype', 'default', 'delete', 'do', 'double', 'dynamic_cast', 'else', 'enum', 'explicit', 'export', 'extern', 'false', 'float', 'for', 'friend', 'goto', 'if', 'inline', 'int', 'long', 'mutable', 'namespace', 'new', 'noexcept', 'not', 'not_eq', 'nullptr', 'operator', 'or', 'or_eq', 'private', 'protected', 'public', 'register', 'reinterpret_cast', 'requires', 'return', 'short', 'signed', 'sizeof', 'static', 'static_assert', 'static_cast', 'struct', 'switch', 'template', 'this', 'thread_local', 'throw', 'true', 'try', 'typedef', 'typeid', 'typename', 'union', 'unsigned', 'using', 'virtual', 'void', 'volatile', 'wchar_t', 'while', 'xor', 'xor_eq', 'setup', 'loop', 'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP', 'LED_BUILTIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'])
const INT_RANGES: Record<string, [number, number]> = {
  byte: [0, 255], char: [-128, 127], short: [-32768, 32767], 'unsigned short': [0, 65535],
  int: [-32768, 32767], 'unsigned int': [0, 65535], long: [-2147483648, 2147483647],
  'unsigned long': [0, 4294967295],
}
const KNOWN_HEADERS = new Set(['Arduino.h', 'Servo.h', 'LedControl.h', 'EEPROM.h', 'Wire.h', 'avr/io.h', 'avr/interrupt.h', 'math.h', 'SPI.h'])
/** Types entiers à largeur fixe (`uint8_t`, …) : reconnus comme conversions vers le type Arduino équivalent. */
/** Types entiers standards hors des 11 types Arduino (casts de pointeurs/adresses). */
const STDINT_ALIASES: Record<string, ParameterDataType> = {
  uintptr_t: 'unsigned long', intptr_t: 'long', size_t: 'unsigned int',
}

const FIXED_WIDTH_TYPES: Record<string, ParameterDataType> = {
  uint8_t: 'byte', int8_t: 'char', uint16_t: 'unsigned int', int16_t: 'int', uint32_t: 'unsigned long', int32_t: 'long',
}
/** Fonctions générées par `generateArduinoCode` : définitions ignorées, appels re-mappés. */
const GLUE_CALLS = new Set(['ab_stepperTick', 'ab_lcdScrollTick'])
/** Définitions de helpers émises par le générateur (ignorées, pas des fonctions utilisateur). */
const KNOWN_GENERATED_FUNCTIONS = new Set(['ab_debounce', 'ab_stepperTick', 'ab_stepperBegin', 'ab_stepperSetSpeed', 'ab_stepperBusy', 'ab_lcdBegin', 'ab_lcdPrint', 'ab_lcdCursor', 'ab_lcdCommand', 'ab_lcdBacklight', 'ab_lcdNibble', 'ab_lcdByte', 'ab_mapFloat', 'ab_mapDouble', 'ab_wsBegin', 'ab_wsPixel', 'ab_wsClear', 'ab_wsRainbow', 'ab_wsShow', 'ab_wsByte', 'ab_stateChange', 'ab_i2cRead', 'ab_spiBegin', 'ab_spiEnd', 'ab_spiMode', 'ab_spiTransfer', 'ab_irqAttach', 'ab_irqDetach', 'ab_irqRead', 'ab_ultrasonic', 'ab_encoder', 'ab_encoderReset', 'ab_joystick', 'ab_shiftWrite', 'ab_lcdScrollTick'])
/** Variables globales d'état des helpers générés (ignorées, pas des variables utilisateur). */
const HELPER_GLOBALS = new Set(['ab_stateCurrent', 'ab_statePrevious', 'ab_stateChanged', 'ab_wsColors', 'ab_wsCount', 'ab_wsBrightness', 'ab_shiftValue', 'ab_stepPin', 'ab_dirPin', 'ab_stepperPosition', 'ab_stepperTarget', 'ab_stepInterval', 'ab_stepAt', 'ab_irqCounts', 'ab_encoderPositions', 'ab_encoderPrevious', 'ab_encoderLast', 'ab_encoderReady', 'ab_lcdAddr', 'ab_lcdLight', 'ab_lcdColumns', 'ab_modelSink'])

let idCounter = 0
export function newImportBlockId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  idCounter += 1
  return `import-${Date.now().toString(36)}-${idCounter}-${Math.random().toString(36).slice(2)}`
}

/** Retire le préfixe généré (`ab_var_`, `ab_const_`, `ab_fn_`, `ab_i_`, `ab_array_`, `ab_timer_`). */
export function stripGeneratedPrefix(name: string): string {
  for (const prefix of ['ab_var_', 'ab_const_', 'ab_fn_', 'ab_array_', 'ab_timer_', 'ab_step_', 'ab_i_']) {
    if (name.startsWith(prefix)) return name.slice(prefix.length)
  }
  return name
}
function isGeneratedSymbol(name: string): boolean {
  return /^(ab_var_|ab_const_|ab_fn_|ab_array_|ab_timer_|ab_step_|ab_i_)/.test(name)
}

/* ------------------------------------------------------------------ */
/* Tokeniseur                                                          */
/* ------------------------------------------------------------------ */

type TokenKind = 'ident' | 'number' | 'string' | 'char' | 'punct' | 'eof'
interface Token { kind: TokenKind; value: string; line: number }

function decodeEscapes(raw: string): { value: string; valid: boolean } {
  let out = ''
  let valid = true
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!
    if (ch !== '\\') { if (ch.charCodeAt(0) > 126 || ch.charCodeAt(0) < 32) valid = false; out += ch; continue }
    const next = raw[++i]
    if (next === undefined) { valid = false; break }
    if (next === 'n') out += '\n'
    else if (next === 't') out += '\t'
    else if (next === 'r') out += '\r'
    else if (next === '0') out += '\0'
    else if (next === 'x') {
      const hex = raw.slice(i + 1, i + 3)
      const code = Number.parseInt(hex, 16)
      if (Number.isNaN(code)) { valid = false; out += 'x' } else { out += String.fromCharCode(code); i += hex.length }
    } else if (next === "'") out += "'"
    else if (next === '"') out += '"'
    else if (next === '\\') out += '\\'
    else { out += next }
  }
  return { value: out, valid }
}

const MULTI_PUNCT = ['<<=', '>>=', '...', '->', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>']
const SINGLE_PUNCT = new Set('{}()[];,=<>+-*/%!&|^?:.~#'.split(''))

export function tokenizeIno(code: string, lineMap: number[]): Token[] {
  const tokens: Token[] = []
  let i = 0
  let line = 0
  const push = (kind: TokenKind, value: string) => tokens.push({ kind, value, line: lineMap[line] ?? line + 1 })
  while (i < code.length) {
    const ch = code[i]!
    if (ch === '\n') { line++; i++; continue }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\f' || ch === '\v') { i++; continue }
    if (ch === '/' && code[i + 1] === '/') { while (i < code.length && code[i] !== '\n') i++; continue }
    if (ch === '/' && code[i + 1] === '*') {
      i += 2
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) { if (code[i] === '\n') line++; i++ }
      i += 2
      continue
    }
    if (ch === '"') {
      let j = i + 1
      let raw = ''
      while (j < code.length && code[j] !== '"') { if (code[j] === '\\') { raw += code[j]! + (code[j + 1] ?? ''); j += 2 } else { if (code[j] === '\n') break; raw += code[j]!; j++ } }
      push('string', decodeEscapes(raw).value)
      i = j + 1
      continue
    }
    if (ch === "'" && code[i + 1] !== undefined) {
      let j = i + 1
      let raw = ''
      while (j < code.length && code[j] !== "'") { if (code[j] === '\\') { raw += code[j]! + (code[j + 1] ?? ''); j += 2 } else { raw += code[j]!; j++ } }
      const decoded = decodeEscapes(raw)
      push('char', String(decoded.value.codePointAt(0) ?? 0))
      i = j + 1
      continue
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(code[i + 1] ?? ''))) {
      let j = i
      if (code[j] === '0' && (code[j + 1] === 'x' || code[j + 1] === 'X')) {
        j += 2
        while (/[0-9a-fA-F]/.test(code[j] ?? '')) j++
      } else if (code[j] === '0' && (code[j + 1] === 'b' || code[j + 1] === 'B')) {
        j += 2
        while (code[j] === '0' || code[j] === '1') j++
      } else {
        while (/[0-9]/.test(code[j] ?? '')) j++
        if (code[j] === '.') { j++; while (/[0-9]/.test(code[j] ?? '')) j++ }
        if (code[j] === 'e' || code[j] === 'E') {
          j++
          if (code[j] === '+' || code[j] === '-') j++
          while (/[0-9]/.test(code[j] ?? '')) j++
        }
      }
      while (/[uUlLfF]/.test(code[j] ?? '')) j++
      push('number', code.slice(i, j))
      i = j
      continue
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i
      while (/[A-Za-z0-9_]/.test(code[j] ?? '')) j++
      push('ident', code.slice(i, j))
      i = j
      continue
    }
    const three = code.slice(i, i + 3)
    const two = code.slice(i, i + 2)
    if (MULTI_PUNCT.includes(three)) { push('punct', three); i += 3; continue }
    if (MULTI_PUNCT.includes(two)) { push('punct', two); i += 2; continue }
    if (SINGLE_PUNCT.has(ch)) { push('punct', ch); i++; continue }
    // Caractère inconnu : ignoré (sera signalé par l'analyse si structurel).
    i++
  }
  tokens.push({ kind: 'eof', value: '', line: lineMap[line] ?? line + 1 })
  return tokens
}

/** Type et valeur d'un littéral numérique C++ (hex, suffixes U/L/f, flottants). */
export function parseNumberLiteral(raw: string): { value: number; type: ParameterDataType } {
  const lower = raw.toLowerCase()
  const isFloat = lower.includes('.') || lower.includes('e') || lower.endsWith('f')
  const suffix = raw.replace(/^0[xX][0-9a-fA-F]+/, '').replace(/^0[bB][01]+/, '').replace(/^[0-9.eE+-]+/, '')
  let value: number
  if (/^0[xX]/.test(raw)) value = Number.parseInt(raw.replace(/[uUlL]+$/i, ''), 16)
  else if (/^0[bB]/.test(raw)) value = Number.parseInt(raw.replace(/^0[bB]/, '').replace(/[uUlL]+$/i, ''), 2)
  else value = Number(raw.replace(/[uUlLfF]+$/, ''))
  if (isFloat) return { value, type: lower.endsWith('f') || !lower.includes('e') && lower.includes('.') ? 'float' : 'float' }
  if (/ul|lu/i.test(suffix)) return { value, type: 'unsigned long' }
  if (/l/i.test(suffix)) return { value, type: 'long' }
  if (/u/i.test(suffix)) return { value, type: 'unsigned int' }
  return { value, type: 'int' }
}

/* ------------------------------------------------------------------ */
/* AST                                                                */
/* ------------------------------------------------------------------ */

export type Expr =
  | { kind: 'lit'; value: FieldValue; dataType: ParameterDataType | 'string'; line: number; raw?: string }
  | { kind: 'ident'; name: string; line: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number }
  | { kind: 'unary'; op: string; expr: Expr; line: number }
  | { kind: 'postfix'; op: '++' | '--'; expr: Expr; line: number }
  | { kind: 'call'; callee: Expr; args: Expr[]; line: number }
  | { kind: 'member'; obj: Expr; prop: string; line: number }
  | { kind: 'index'; base: Expr; index: Expr; line: number }
  | { kind: 'cast'; type: ParameterDataType; expr: Expr; line: number }
  | { kind: 'ternary'; cond: Expr; whenTrue: Expr; whenFalse: Expr; line: number }
  | { kind: 'assign'; target: Expr; op: string; value: Expr; line: number }

export type Stmt =
  | { kind: 'decl'; isConst: boolean; isStatic: boolean; isVolatile: boolean; type: string; name: string; init: Expr | null; arraySize: Expr | null; arrayInit: Expr[] | null; line: number }
  | { kind: 'expr'; expr: Expr; line: number }
  | { kind: 'if'; cond: Expr; thenBody: Stmt[]; elseIfs: { cond: Expr; body: Stmt[] }[]; elseBody: Stmt[] | null; line: number }
  | { kind: 'for'; init: Stmt | null; cond: Expr | null; update: Expr | null; body: Stmt[]; line: number }
  | { kind: 'while'; cond: Expr; body: Stmt[]; doWhile: boolean; line: number }
  | { kind: 'switch'; value: Expr; cases: { value: Expr | null; body: Stmt[] }[]; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'return'; value: Expr | null; line: number }
  | { kind: 'block'; body: Stmt[]; line: number }
  | { kind: 'empty'; line: number }
  | { kind: 'unsupported'; line: number; reason: string }

export interface FuncDef {
  kind: 'funcdef'
  returnType: string
  name: string
  params: { name: string; type: string; hasDefault: boolean; line: number }[]
  body: Stmt[]
  line: number
}
export type TopItem =
  | { kind: 'setup' | 'loop'; body: Stmt[]; line: number }
  | { kind: 'funcdef'; def: FuncDef }
  | { kind: 'decl'; stmt: Extract<Stmt, { kind: 'decl' }> }
  | { kind: 'object'; typeName: string; name: string; args: Expr[]; isStatic: boolean; line: number }
  | { kind: 'skipped'; name: string; line: number }
  | { kind: 'unsupported'; line: number; source: string; reason: string }

class ParseError extends Error {
  line: number
  constructor(message: string, line: number) { super(message); this.line = line }
}

const BINARY_PRECEDENCE: Record<string, number> = {
  '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5,
  '==': 6, '!=': 6, '<': 7, '<=': 7, '>': 7, '>=': 7,
  '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10,
}
const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='])

class Parser {
  private pos = 0
  constructor(private readonly tokens: Token[]) {}
  peek(offset = 0): Token { return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)]! }
  next(): Token { const tok = this.tokens[this.pos]!; if (this.pos < this.tokens.length - 1) this.pos++; return tok }
  at(value: string): boolean { return this.peek().value === value }
  atEof(): boolean { return this.peek().kind === 'eof' }
  match(value: string): boolean { if (this.at(value)) { this.next(); return true } return false }
  expect(value: string): Token {
    if (!this.at(value)) throw new ParseError(`« ${value} » attendu, « ${this.peek().value || 'fin de fichier'} » trouvé`, this.peek().line)
    return this.next()
  }
  expectIdent(what = 'identifiant'): Token {
    const tok = this.peek()
    if (tok.kind !== 'ident') throw new ParseError(`${what} attendu, « ${tok.value || 'fin de fichier'} » trouvé`, tok.line)
    return this.next()
  }
  /** Saute jusqu'au prochain `;` à profondeur 0 ; une `}` fermante n'est pas consommée. */
  recover(): void {
    let depth = 0
    while (!this.atEof()) {
      const tok = this.peek()
      if ((tok.value === '{' || tok.value === '(' || tok.value === '[')) { depth++; this.next(); continue }
      if (tok.value === '}' || tok.value === ')' || tok.value === ']') {
        if (depth === 0) return
        depth--
        this.next()
        continue
      }
      this.next()
      if (tok.value === ';' && depth === 0) return
    }
  }
  /** Saute jusqu'au `;` suivant à profondeur 0 (déclarateurs multiples, initialiseurs) et le consomme. */
  skipUntilSemicolon(): void {
    let depth = 0
    while (!this.atEof()) {
      const tok = this.next()
      if (tok.value === '{' || tok.value === '(' || tok.value === '[') depth++
      else if (tok.value === '}' || tok.value === ')' || tok.value === ']') depth--
      else if (tok.value === ';' && depth === 0) return
    }
  }

  /** Saute un attribut GCC `__attribute__((…))` après un déclarateur, s'il est présent. */
  skipAttribute(): void {
    if (this.peek().kind === 'ident' && this.peek().value === '__attribute__') {
      this.next()
      if (this.at('(')) this.skipBalancedParens()
    }
  }

  /** Saute un bloc `{ … }` équilibré (le `{` courant est consommé). */
  skipBalancedBraces(): void {
    this.expect('{')
    let depth = 1
    while (depth > 0 && !this.atEof()) {
      const tok = this.next()
      if (tok.value === '{') depth++
      else if (tok.value === '}') depth--
    }
  }
  /** Saute une liste `( … )` équilibrée (le `(` courant est consommé). */
  skipBalancedParens(): void {
    this.expect('(')
    let depth = 1
    while (depth > 0 && !this.atEof()) {
      const tok = this.next()
      if (tok.value === '(') depth++
      else if (tok.value === ')') depth--
    }
  }

  /* ---------------- expressions ---------------- */

  parseExpression(): Expr { return this.parseAssignment() }

  private parseAssignment(): Expr {
    const left = this.parseConditional()
    const tok = this.peek()
    if (tok.kind === 'punct' && ASSIGN_OPS.has(tok.value)) {
      this.next()
      const right = this.parseAssignment()
      return { kind: 'assign', target: left, op: tok.value, value: right, line: left.line }
    }
    return left
  }

  private parseConditional(): Expr {
    const cond = this.parseBinary(1)
    if (!this.at('?')) return cond
    this.next()
    const whenTrue = this.parseExpression()
    this.expect(':')
    const whenFalse = this.parseConditional()
    return { kind: 'ternary', cond, whenTrue, whenFalse, line: cond.line }
  }

  private parseBinary(minPrec: number): Expr {
    let left = this.parseUnary()
    for (;;) {
      const tok = this.peek()
      const prec = tok.kind === 'punct' ? BINARY_PRECEDENCE[tok.value] : undefined
      if (prec === undefined || prec < minPrec) return left
      this.next()
      const right = this.parseBinary(prec + 1)
      left = { kind: 'binary', op: tok.value, left, right, line: left.line }
    }
  }

  private parseUnary(): Expr {
    const tok = this.peek()
    if (tok.kind === 'punct' && ['!', '-', '+', '~', '++', '--'].includes(tok.value)) {
      this.next()
      const expr = this.parseUnary()
      return { kind: 'unary', op: tok.value, expr, line: tok.line }
    }
    if (tok.value === '(') {
      // Conversion explicite `(type)expr` (y compris `unsigned long` et `uint8_t`).
      const typeName = this.readTypeNameAt(1)
      if (typeName) {
        const consumed = this.peek(1).value === 'unsigned' ? 2 : 1
        if (this.peek(1 + consumed).value === ')' && this.peek(1).kind === 'ident') {
          this.next()
          for (let k = 0; k < consumed; k++) this.next()
          this.expect(')')
          const expr = this.parseUnary()
          return { kind: 'cast', type: typeName, expr, line: tok.line }
        }
      }
    }
    return this.parsePostfix()
  }

  /** Lit un nom de type à partir de `offset` sans avancer, ou null. */
  private readTypeNameAt(offset: number): ParameterDataType | null {
    const first = this.peek(offset)
    if (first.kind !== 'ident') return null
    if (first.value === 'unsigned') {
      const second = this.peek(offset + 1)
      const combined = `unsigned ${second.value}`
      if (TYPE_SET.has(combined)) return combined as ParameterDataType
      if (second.value === 'char') return 'char'
      return null
    }
    if (first.value in FIXED_WIDTH_TYPES) return FIXED_WIDTH_TYPES[first.value]!
    if (first.value in STDINT_ALIASES) return STDINT_ALIASES[first.value]!
    return TYPE_SET.has(first.value) ? first.value as ParameterDataType : null
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary()
    for (;;) {
      if (this.at('.') || this.at('->')) {
        this.next()
        const prop = this.expectIdent('nom de membre')
        expr = { kind: 'member', obj: expr, prop: prop.value, line: expr.line }
        continue
      }
      if (this.at('[')) {
        this.next()
        const index = this.parseExpression()
        this.expect(']')
        expr = { kind: 'index', base: expr, index, line: expr.line }
        continue
      }
      if (this.at('(')) {
        this.next()
        const args: Expr[] = []
        if (!this.at(')')) {
          for (;;) {
            args.push(this.parseExpression())
            if (!this.match(',')) break
          }
        }
        this.expect(')')
        expr = { kind: 'call', callee: expr, args, line: expr.line }
        continue
      }
      if (this.at('++') || this.at('--')) {
        const op = this.next().value as '++' | '--'
        expr = { kind: 'postfix', op, expr, line: expr.line }
        continue
      }
      return expr
    }
  }

  private parsePrimary(): Expr {
    const tok = this.peek()
    if (tok.kind === 'number') {
      this.next()
      const parsed = parseNumberLiteral(tok.value)
      return { kind: 'lit', value: parsed.value, dataType: parsed.type, line: tok.line, raw: tok.value }
    }
    if (tok.kind === 'string') {
      this.next()
      return { kind: 'lit', value: tok.value, dataType: 'string', line: tok.line }
    }
    if (tok.kind === 'char') {
      this.next()
      return { kind: 'lit', value: Number(tok.value), dataType: 'char', line: tok.line }
    }
    if (tok.kind === 'ident') {
      this.next()
      if (tok.value === 'true') return { kind: 'lit', value: 1, dataType: 'bool', line: tok.line }
      if (tok.value === 'false') return { kind: 'lit', value: 0, dataType: 'bool', line: tok.line }
      return { kind: 'ident', name: tok.value, line: tok.line }
    }
    if (tok.value === '(') {
      this.next()
      const inner = this.parseExpression()
      this.expect(')')
      return inner
    }
    throw new ParseError(`expression attendue, « ${tok.value || 'fin de fichier'} » trouvé`, tok.line)
  }

  /* ---------------- instructions ---------------- */

  parseStatementList(): Stmt[] {
    const out: Stmt[] = []
    while (!this.atEof() && !this.at('}')) {
      const start = this.pos
      try {
        const stmt = this.parseStatement()
        if (stmt) out.push(stmt)
      } catch (error) {
        if (error instanceof ParseError) {
          out.push({ kind: 'unsupported', line: error.line, reason: error.message })
          if (this.pos === start) this.next()
          else this.recover()
        } else throw error
      }
    }
    return out
  }

  private parseStatement(): Stmt | null {
    const tok = this.peek()
    if (tok.value === ';') { this.next(); return { kind: 'empty', line: tok.line } }
    if (tok.value === '{') {
      this.next()
      const body = this.parseStatementList()
      this.expect('}')
      return { kind: 'block', body, line: tok.line }
    }
    if (tok.kind === 'ident' && tok.value === 'if') return this.parseIf()
    if (tok.kind === 'ident' && tok.value === 'for') return this.parseFor()
    if (tok.kind === 'ident' && tok.value === 'while') return this.parseWhile()
    if (tok.kind === 'ident' && tok.value === 'do') {
      this.next()
      const body = this.parseBody()
      const whileTok = this.peek()
      if (!(whileTok.kind === 'ident' && whileTok.value === 'while')) throw new ParseError('« while » attendu après « do »', whileTok.line)
      this.next()
      this.expect('(')
      const cond = this.parseExpression()
      this.expect(')')
      this.expect(';')
      return { kind: 'while', cond, body, doWhile: true, line: tok.line }
    }
    if (tok.kind === 'ident' && tok.value === 'switch') return this.parseSwitch()
    if (tok.kind === 'ident' && tok.value === 'return') {
      this.next()
      if (this.at(';')) { this.next(); return { kind: 'return', value: null, line: tok.line } }
      const value = this.parseExpression()
      this.expect(';')
      return { kind: 'return', value, line: tok.line }
    }
    if (tok.kind === 'ident' && tok.value === 'break') { this.next(); this.expect(';'); return { kind: 'break', line: tok.line } }
    if (tok.kind === 'ident' && tok.value === 'continue') { this.next(); this.expect(';'); return { kind: 'continue', line: tok.line } }
    // Déclaration locale : `const` / `static` / `volatile` / type suivi d'un nom.
    if (this.looksLikeDeclaration()) return this.parseDeclaration()
    const expr = this.parseExpression()
    this.expect(';')
    return { kind: 'expr', expr, line: expr.line }
  }

  private parseBody(): Stmt[] {
    if (this.at('{')) {
      this.next()
      const body = this.parseStatementList()
      this.expect('}')
      return body
    }
    const stmt = this.parseStatement()
    return stmt ? [stmt] : []
  }

  private parseIf(): Stmt {
    const tok = this.expectIdent()
    this.expect('(')
    const cond = this.parseExpression()
    this.expect(')')
    const thenBody = this.parseBody()
    const elseIfs: { cond: Expr; body: Stmt[] }[] = []
    let elseBody: Stmt[] | null = null
    while (this.peek().kind === 'ident' && this.peek().value === 'else') {
      this.next()
      if (this.peek().kind === 'ident' && this.peek().value === 'if') {
        this.next()
        this.expect('(')
        const elifCond = this.parseExpression()
        this.expect(')')
        elseIfs.push({ cond: elifCond, body: this.parseBody() })
      } else {
        elseBody = this.parseBody()
        break
      }
    }
    return { kind: 'if', cond, thenBody, elseIfs, elseBody, line: tok.line }
  }

  private parseFor(): Stmt {
    const tok = this.expectIdent()
    this.expect('(')
    let init: Stmt | null = null
    if (!this.at(';')) {
      if (this.looksLikeDeclaration()) init = this.parseDeclaration(false)
      else {
        const expr = this.parseExpression()
        init = { kind: 'expr', expr, line: expr.line }
      }
    }
    this.expect(';')
    let cond: Expr | null = null
    if (!this.at(';')) cond = this.parseExpression()
    this.expect(';')
    let update: Expr | null = null
    if (!this.at(')')) update = this.parseExpression()
    this.expect(')')
    const body = this.parseBody()
    return { kind: 'for', init, cond, update, body, line: tok.line }
  }

  private parseWhile(): Stmt {
    const tok = this.expectIdent()
    this.expect('(')
    const cond = this.parseExpression()
    this.expect(')')
    const body = this.parseBody()
    return { kind: 'while', cond, body, doWhile: false, line: tok.line }
  }

  private parseSwitch(): Stmt {
    const tok = this.expectIdent()
    this.expect('(')
    const value = this.parseExpression()
    this.expect(')')
    this.expect('{')
    const cases: { value: Expr | null; body: Stmt[] }[] = []
    while (!this.atEof() && !this.at('}')) {
      const label = this.peek()
      if (label.kind === 'ident' && label.value === 'case') {
        this.next()
        const caseValue = this.parseExpression()
        this.expect(':')
        cases.push({ value: caseValue, body: this.parseCaseBody() })
      } else if (label.kind === 'ident' && label.value === 'default') {
        this.next()
        this.expect(':')
        cases.push({ value: null, body: this.parseCaseBody() })
      } else {
        throw new ParseError('« case » ou « default » attendu dans un switch', label.line)
      }
    }
    this.expect('}')
    return { kind: 'switch', value, cases, line: tok.line }
  }

  private parseCaseBody(): Stmt[] {
    const out: Stmt[] = []
    while (!this.atEof() && !this.at('}')) {
      const tok = this.peek()
      if (tok.kind === 'ident' && (tok.value === 'case' || tok.value === 'default')) break
      const stmt = this.parseStatement()
      if (stmt) out.push(stmt)
    }
    return out
  }

  /** `int x = 5;`, `const float v = 1.5;`, `int tab[2] = {…};`, `int x;`. */
  private parseDeclaration(withSemicolon = true): Extract<Stmt, { kind: 'decl' }> {
    const first = this.peek()
    let isConst = false
    let isStatic = false
    let isVolatile = false
    for (;;) {
      const tok = this.peek()
      if (tok.kind === 'ident' && tok.value === 'const') { isConst = true; this.next(); continue }
      if (tok.kind === 'ident' && tok.value === 'static') { isStatic = true; this.next(); continue }
      if (tok.kind === 'ident' && tok.value === 'volatile') { isVolatile = true; this.next(); continue }
      break
    }
    const type = this.readTypeName()
    if (!type) throw new ParseError('type de déclaration attendu', this.peek().line)
    // Pointeur (`char*`, `int*`) : hors sous-ensemble.
    if (this.at('*')) throw new ParseError('pointeur non supporté', this.peek().line)
    const nameTok = this.expectIdent('nom de variable')
    let arraySize: Expr | null = null
    let arrayInit: Expr[] | null = null
    if (this.at('[')) {
      this.next()
      if (!this.at(']')) arraySize = this.parseExpression()
      this.expect(']')
    }
    this.skipAttribute()
    let init: Expr | null = null
    if (this.match('=')) {
      if (this.at('{')) {
        this.next()
        arrayInit = []
        if (!this.at('}')) {
          for (;;) {
            arrayInit.push(this.parseExpression())
            if (!this.match(',')) break
          }
        }
        this.expect('}')
      } else {
        init = this.parseExpression()
      }
    }
    if (withSemicolon) this.expect(';')
    return { kind: 'decl', isConst, isStatic, isVolatile, type, name: nameTok.value, init, arraySize, arrayInit, line: first.line }
  }

  /** Lit un nom de type (éventuellement `unsigned …`) en avançant. */
  private readTypeName(): string | null {
    const first = this.peek()
    if (first.kind !== 'ident') return null
    if (first.value === 'unsigned') {
      const second = this.peek(1)
      const combined = `unsigned ${second.value}`
      if (TYPE_SET.has(combined) || second.value === 'char') { this.next(); this.next(); return combined }
      return null
    }
    if (TYPE_SET.has(first.value)) { this.next(); return first.value }
    return null
  }

  /** Vrai si l'instruction courante ressemble à une déclaration. */
  private looksLikeDeclaration(): boolean {
    const first = this.peek()
    if (first.kind !== 'ident') return false
    if (['const', 'static', 'volatile'].includes(first.value)) return true
    if (first.value === 'unsigned') return this.peek(2).kind === 'ident'
    if (TYPE_SET.has(first.value)) return this.peek(1).kind === 'ident'
    // Type défini par l'utilisateur (`DateTime x = …;`, `String s = …;`).
    return this.peek(1).kind === 'ident' && this.peek(1).value !== 'setup' && this.peek(1).value !== 'loop'
  }

  /* ---------------- niveau supérieur ---------------- */

  parseTopLevel(): TopItem[] {
    const items: TopItem[] = []
    while (!this.atEof()) {
      const start = this.pos
      try {
        const item = this.parseTopItem()
        if (item) items.push(item)
      } catch (error) {
        if (error instanceof ParseError) {
          items.push({ kind: 'unsupported', line: error.line, source: '', reason: error.message })
          if (this.pos === start) this.next()
          else if (this.at('{')) this.skipBalancedBraces()
          else this.recover()
        } else throw error
      }
    }
    return items
  }

  private parseTopItem(): TopItem | null {
    const tok = this.peek()
    // `struct` / `class` / `enum` / `typedef` : hors sous-ensemble sauf helpers `ab_*`.
    if (tok.kind === 'ident' && ['struct', 'class', 'union', 'enum', 'typedef'].includes(tok.value)) {
      const kind = this.next().value
      const nameTok = this.peek().kind === 'ident' ? this.next() : null
      const name = nameTok?.value ?? ''
      if (this.at('{')) this.skipBalancedBraces()
      this.match(';')
      if (name.startsWith('ab_')) return { kind: 'skipped', name, line: tok.line }
      return { kind: 'unsupported', line: tok.line, source: `${kind} ${name}`, reason: 'type composé non supporté' }
    }
    // ISR Arduino (`ISR(INT0_vect) { … }`) : helper matériel, ignoré.
    if (tok.kind === 'ident' && tok.value === 'ISR') {
      this.next()
      this.skipBalancedParens()
      if (this.at('{')) this.skipBalancedBraces()
      return { kind: 'skipped', name: 'ISR', line: tok.line }
    }
    // Qualificateurs éventuels.
    let isStatic = false
    let isConst = false
    let isVolatile = false
    while (this.peek().kind === 'ident' && ['static', 'const', 'volatile'].includes(this.peek().value)) {
      if (this.peek().value === 'static') isStatic = true
      if (this.peek().value === 'const') isConst = true
      if (this.peek().value === 'volatile') isVolatile = true
      this.next()
    }
    const typeTok = this.peek()
    if (typeTok.kind !== 'ident') {
      if (typeTok.value === ';') { this.next(); return null }
      throw new ParseError(`déclaration attendue, « ${typeTok.value || 'fin de fichier'} » trouvé`, typeTok.line)
    }
    // `void setup()` / `void loop()` / fonction utilisateur / prototype.
    const typeName = this.readTopTypeName()
    if (!typeName) throw new ParseError(`type attendu, « ${typeTok.value} » trouvé`, typeTok.line)
    if (this.at('*')) throw new ParseError('pointeur non supporté', this.peek().line)
    const nameTok = this.expectIdent('nom')
    const name = nameTok.value
    // Définition d'un helper généré : ignorée sans analyser ses paramètres
    // (types `uint8_t`, tableaux `static`, … hors sous-ensemble).
    if (KNOWN_GENERATED_FUNCTIONS.has(name) && this.at('(')) {
      this.skipBalancedParens()
      if (this.at('{')) this.skipBalancedBraces()
      else this.match(';')
      return { kind: 'skipped', name, line: tok.line }
    }
    if (this.at('(')) {
      // Fonction ou construction d'objet (`LiquidCrystal_I2C lcd(…);`).
      if (typeName === 'void' || (name === 'setup' || name === 'loop') || this.isFunctionSignatureAhead()) {
        return this.parseFunctionOrContainer(typeName, name, isStatic)
      }
      // Construction d'objet : `Type nom(args);`
      this.next()
      const args: Expr[] = []
      if (!this.at(')')) {
        for (;;) {
          args.push(this.parseExpression())
          if (!this.match(',')) break
        }
      }
      this.expect(')')
      this.expect(';')
      return { kind: 'object', typeName, name, args, isStatic, line: tok.line }
    }
    // Déclaration globale (variable, constante, tableau) ou objet sans argument
    // (`Servo s;`, `RTC_DS3231 rtc;`) quand le type n'est pas un type Arduino.
    if (this.at(';') || this.at('=') || this.at('[')) {
      // Variables d'état générées à déclarateurs multiples (`static uint8_t ab_lcdAddr = 39, …;`) : ignorées.
      if (!TYPE_SET.has(typeName) && (HELPER_GLOBALS.has(name) || name.startsWith('ab_'))) {
        this.skipUntilSemicolon()
        return { kind: 'skipped', name, line: tok.line }
      }
      if (!TYPE_SET.has(typeName) && typeName !== 'String' && this.at('=')) {
        // Construction d'objet avec initialisation (`LedControl lc = LedControl(…);`).
        this.next()
        const init = this.parseExpression()
        this.expect(';')
        const args = init.kind === 'call' ? init.args : []
        return { kind: 'object', typeName, name, args, isStatic, line: tok.line }
      }
      if (!TYPE_SET.has(typeName) && typeName !== 'String' && this.at(';')) {
        this.next()
        return { kind: 'object', typeName, name, args: [], isStatic, line: tok.line }
      }
      // Rejoue une déclaration complète : on a déjà consommé type + nom.
      let arraySize: Expr | null = null
      let arrayInit: Expr[] | null = null
      if (this.at('[')) {
        this.next()
        if (!this.at(']')) arraySize = this.parseExpression()
        this.expect(']')
      }
      this.skipAttribute()
      let init: Expr | null = null
      if (this.match('=')) {
        if (this.at('{')) {
          this.next()
          arrayInit = []
          if (!this.at('}')) {
            for (;;) {
              arrayInit.push(this.parseExpression())
              if (!this.match(',')) break
            }
          }
          this.expect('}')
        } else init = this.parseExpression()
      }
      this.expect(';')
      return { kind: 'decl', stmt: { kind: 'decl', isConst, isStatic, isVolatile, type: typeName, name, init, arraySize, arrayInit, line: tok.line } }
    }
    throw new ParseError(`« ( », « ; » ou « = » attendu après « ${name} »`, this.peek().line)
  }

  /**
   * Vrai si la liste entre parenthèses ressemble à des paramètres
   * (`type nom`, `type nom = défaut`, `void`, vide) plutôt qu'à des
   * arguments de construction d'objet (`0x27, 20, 4`).
   */
  private isFunctionSignatureAhead(): boolean {
    let depth = 0
    let segmentStart = true
    let segmentLooksLikeParam = true
    for (let i = this.pos; i < this.tokens.length; i++) {
      const tok = this.tokens[i]!
      if (tok.value === '(') { depth++; continue }
      if (tok.value === ')') {
        depth--
        if (depth === 0) return segmentLooksLikeParam
        continue
      }
      if (depth !== 1) continue
      if (tok.value === ',') { segmentStart = true; continue }
      if (segmentStart) {
        // Premier jeton du segment : un type, `void`, ou `...`.
        segmentLooksLikeParam = segmentLooksLikeParam &&
          (tok.kind === 'ident' || tok.value === '...')
        segmentStart = false
      } else if (tok.kind === 'number' || tok.kind === 'string' || tok.kind === 'char') {
        segmentLooksLikeParam = false
      }
    }
    return false
  }

  private readTopTypeName(): string | null {
    const first = this.peek()
    if (first.kind !== 'ident') return null
    if (first.value === 'unsigned') {
      const second = this.peek(1)
      const combined = `unsigned ${second.value}`
      this.next(); this.next()
      return combined
    }
    this.next()
    return first.value
  }

  private parseFunctionOrContainer(typeName: string, name: string, _isStatic: boolean): TopItem | null {
    const line = this.peek().line
    this.expect('(')
    const params: FuncDef['params'] = []
    if (!(this.at(')') || (this.peek().kind === 'ident' && this.peek().value === 'void' && this.peek(1).value === ')'))) {
      for (;;) {
        const paramLine = this.peek().line
        const paramType = this.readTypeName()
        if (!paramType) {
          if (this.peek().value === '...') throw new ParseError('paramètres variadiques non supportés', this.peek().line)
          throw new ParseError('type de paramètre attendu', this.peek().line)
        }
        if (this.at('*')) throw new ParseError('paramètre pointeur non supporté', this.peek().line)
        const paramName = this.expectIdent('nom de paramètre')
        let hasDefault = false
        if (this.match('=')) { hasDefault = true; this.parseExpression() }
        params.push({ name: paramName.value, type: paramType, hasDefault, line: paramLine })
        if (!this.match(',')) break
      }
    } else if (this.peek().kind === 'ident' && this.peek().value === 'void') {
      this.next()
    }
    this.expect(')')
    if ((name === 'setup' || name === 'loop') && params.length) {
      throw new ParseError(`${name}() ne prend pas de paramètre`, line)
    }
    if (this.at(';')) {
      this.next()
      return null // Prototype : ignoré silencieusement (le générateur en émet).
    }
    this.expect('{')
    const body = this.parseStatementList()
    this.expect('}')
    if ((typeName === 'void' && (name === 'setup' || name === 'loop')) || name === 'setup' || name === 'loop') {
      return { kind: name as 'setup' | 'loop', body, line }
    }
    return { kind: 'funcdef', def: { kind: 'funcdef', returnType: typeName, name, params, body, line } }
  }
}

/* ------------------------------------------------------------------ */
/* Traduction AST → blocs                                             */
/* ------------------------------------------------------------------ */

class Untranslatable extends Error {
  constructor(public readonly reason: string) { super(reason) }
}

interface SymbolInfo { kind: 'variable' | 'constant' | 'param' | 'define'; type: ParameterDataType; paramId?: string; functionId?: string }
interface FuncInfo { returnType: string; params: { name: string; type: ParameterDataType; id: string }[]; blockId: string }
interface ObjectInfo { className: string; pin?: FieldValue; address?: number; columns?: number }
interface LoopContext { counterName: string | null; loopId: string }

const BUILTIN_CONSTANTS: Record<string, number> = { HIGH: 1, LOW: 0, LED_BUILTIN: 13 }
const PIN_FIELD_OPTIONS: Record<string, readonly (string | number)[]> = {
  pin_mode: [13, 9, 6, 3, 2], digital_write: [13, 9, 2], analog_write: [9, 6, 5, 3],
  buzzer: [8, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13], servo_write: [6, 9],
}

function countBlocks(blocks: Block[]): number {
  return blocks.reduce((total, block) => total + 1 + countBlocks(block.children), 0)
}

class Importer {
  readonly blocks: Block[] = []
  readonly untranslated: InoImportUntranslated[] = []
  readonly warnings: InoImportWarning[] = []
  readonly info: string[] = []
  libraries: string[] = []
  private readonly symbols = new Map<string, SymbolInfo>()
  private readonly functions = new Map<string, FuncInfo>()
  private readonly objects = new Map<string, ObjectInfo>()
  private readonly defines = new Map<string, { type: ParameterDataType; value: FieldValue; unsupported?: boolean }>()
  /** Valeurs littérales des constantes déclarées (repli pour les broches de builtins). */
  private readonly constLiterals = new Map<string, number>()
  private readonly loopStack: LoopContext[] = []
  /** Tableaux `matrix_<nom>_<n>[8]` générés, retenus pour reconstruire les grilles personnalisées. */
  private readonly matrixArrays = new Map<string, number[]>()
  private readonly switchLoopDepths: number[] = []
  private currentFunction: { returnType: string; name: string; blockId: string } | null = null
  private pendingI2c: { address: FieldValue; value: FieldValue } | null = null
  private hasSetup = false
  private hasLoop = false

  constructor(
    private readonly sourceLines: string[],
    libraries: string[],
    defines: Map<string, { type: ParameterDataType; value: FieldValue; unsupported?: boolean }>,
    untranslated: InoImportUntranslated[],
    warnings: InoImportWarning[],
  ) {
    this.libraries = libraries
    this.defines = defines
    this.untranslated.push(...untranslated)
    this.warnings.push(...warnings)
  }

  private sourceAt(line: number): string {
    return (this.sourceLines[line - 1] ?? '').trim()
  }

  private untranslatable(line: number, reason: string): void {
    this.untranslated.push({ line, source: this.sourceAt(line), reason })
  }

  private warn(line: number, message: string): void {
    this.warnings.push({ line, message })
  }

  private mk(key: BlockKey, fields: Block['fields'], children: Block[] = []): Block {
    const block: Block = { id: newImportBlockId(), key, parentId: null, fields, children }
    for (const child of children) child.parentId = block.id
    return block
  }

  /** Nom de symbole après retrait d'un préfixe généré exact (`ab_var_…`). */
  private cleanName(raw: string, line: number): string {
    if (!isGeneratedSymbol(raw)) {
      if (raw.startsWith('ab_')) this.warn(line, `Identifiant « ${raw} » commençant par ab_ conservé tel quel (ambigu avec les symboles générés).`)
      return raw
    }
    return stripGeneratedPrefix(raw)
  }

  private lookup(name: string): SymbolInfo | undefined {
    return this.symbols.get(name) ?? (isGeneratedSymbol(name) ? this.symbols.get(stripGeneratedPrefix(name)) : undefined)
  }

  private lookupFunction(name: string): FuncInfo | undefined {
    return this.functions.get(name) ?? (name.startsWith('ab_fn_') ? this.functions.get(name.slice('ab_fn_'.length)) : undefined)
  }

  /* ---------------- point d'entrée ---------------- */

  run(items: TopItem[]): InoImportResult {
    // Macros littérales `#define` : matérialisées en blocs `constant` initialisés
    // (SPEC-66), sinon les références régénéreraient une constante synthétisée à 0.
    for (const [name, define] of this.defines) {
      if (define.unsupported || RESERVED.has(name) || this.symbols.has(name)) continue
      this.symbols.set(name, { kind: 'constant', type: define.type })
      if (typeof define.value === 'number') this.constLiterals.set(name, define.value)
      this.blocks.push(this.mk('constant', { mode: 'init', name, dataType: define.type, value: define.value }, []))
    }
    // Passe 1 : signatures de fonctions (résolution en deux passes).
    const funcBlocks = new Map<string, Block>()
    for (const item of items) {
      if (item.kind !== 'funcdef') continue
      const def = item.def
      const name = this.cleanName(def.name, def.line)
      if (this.functions.has(name)) { this.untranslatable(def.line, 'fonction déjà déclarée'); continue }
      if (RESERVED.has(name) && !['setup', 'loop'].includes(name)) { this.untranslatable(def.line, 'nom de fonction réservé'); continue }
      if (def.params.some(p => p.hasDefault)) {
        this.untranslatable(def.line, 'paramètre par défaut non supporté')
        continue
      }
      if (def.params.some(p => !TYPE_SET.has(p.type))) {
        this.untranslatable(def.line, 'type de paramètre non supporté')
        continue
      }
      const paramNames = new Set<string>()
      let duplicate = false
      for (const param of def.params) {
        if (paramNames.has(param.name)) duplicate = true
        paramNames.add(param.name)
      }
      if (duplicate) { this.untranslatable(def.line, 'paramètre dupliqué'); continue }
      const block = this.mk('function_def', { name, returnType: def.returnType }, [])
      const paramBlocks: Block[] = []
      const params = def.params.map(p => {
        const paramBlock = this.mk('param', { name: p.name, dataType: p.type as ParameterDataType }, [])
        paramBlock.parentId = block.id
        paramBlocks.push(paramBlock)
        return { name: p.name, type: p.type as ParameterDataType, id: paramBlock.id }
      })
      block.children = paramBlocks
      this.functions.set(name, { returnType: def.returnType, params, blockId: block.id })
      funcBlocks.set(name, block)
    }
    // Passe 2 : traduction dans l'ordre du fichier.
    for (const item of items) {
      try {
        if (item.kind === 'setup' || item.kind === 'loop') this.translateContainer(item.kind, item.body, item.line)
        else if (item.kind === 'decl') {
          const block = this.translateDecl(item.stmt, null)
          if (block) this.blocks.push(block)
        } else if (item.kind === 'object') this.translateObject(item)
        else if (item.kind === 'funcdef') {
          const name = this.cleanName(item.def.name, item.def.line)
          const block = funcBlocks.get(name)
          if (!block) continue
          const info = this.functions.get(name)!
          const previous = this.currentFunction
          this.currentFunction = { returnType: info.returnType, name, blockId: block.id }
          // Un paramètre peut masquer un global du même nom : les liaisons
          // précédentes sont sauvegardées puis restaurées après le corps,
          // sinon le global disparaît du registre pour la suite du sketch.
          const shadowed = info.params.map(param => ({
            name: param.name,
            symbol: this.symbols.get(param.name),
            literal: this.constLiterals.get(param.name),
          }))
          for (const param of info.params) {
            this.symbols.set(param.name, { kind: 'param', type: param.type, paramId: param.id, functionId: block.id })
            this.constLiterals.delete(param.name)
          }
          const body = this.translateList(item.def.body, block)
          block.children = [...block.children, ...body]
          for (const entry of shadowed) {
            if (entry.symbol) this.symbols.set(entry.name, entry.symbol)
            else this.symbols.delete(entry.name)
            if (entry.literal !== undefined) this.constLiterals.set(entry.name, entry.literal)
            else this.constLiterals.delete(entry.name)
          }
          this.currentFunction = previous
          this.blocks.push(block)
        } else if (item.kind === 'unsupported') {
          this.untranslated.push({ line: item.line, source: item.source || this.sourceAt(item.line), reason: item.reason })
        } else if (item.kind === 'skipped') {
          this.info.push(`Définition générée ignorée : ${item.name} (ligne ${item.line}).`)
        }
      } catch (error) {
        if (error instanceof Untranslatable) this.untranslatable(item.kind === 'funcdef' ? item.def.line : item.kind === 'decl' ? item.stmt.line : item.line, error.reason)
        else throw error
      }
    }
    if (!this.hasSetup && !this.hasLoop) {
      return { blocks: [], translatedCount: 0, untranslated: this.untranslated, warnings: this.warnings, libraries: this.libraries, info: this.info,
        error: 'Sketch Arduino invalide : setup() et loop() sont absents.' }
    }
    if (!this.hasSetup) {
      this.warn(1, 'setup() absent : un conteneur setup vide a été créé.')
      this.blocks.unshift(this.mk('setup', {}, []))
    }
    if (!this.hasLoop) {
      this.warn(1, 'loop() absent : un conteneur loop vide a été créé.')
      this.blocks.push(this.mk('loop', {}, []))
    }
    return { blocks: this.blocks, translatedCount: countBlocks(this.blocks), untranslated: this.untranslated, warnings: this.warnings, libraries: this.libraries, info: this.info }
  }

  private translateContainer(kind: 'setup' | 'loop', body: Stmt[], line: number): void {
    if (kind === 'setup') this.hasSetup = true
    else this.hasLoop = true
    let container = this.blocks.find(b => b.key === kind)
    if (!container) {
      container = this.mk(kind, {}, [])
      // Les conteneurs setup/loop restent à la racine, dans l'ordre du fichier.
      this.blocks.push(container)
    }
    container.children = [...container.children, ...this.translateList(body, container)]
    void line
  }

  private translateObject(item: Extract<TopItem, { kind: 'object' }>): void {
    const { typeName, name, args } = item
    if (name.startsWith('servoPin') || name.startsWith('servoBlock_') || name === 'lc' || name.startsWith('matrix_') || name.startsWith('ab_')) {
      // Objets émis par le générateur : ignorés silencieusement.
      if (name.startsWith('servoPin')) {
        const pin = Number(name.slice('servoPin'.length))
        if (Number.isInteger(pin)) this.objects.set(name, { className: 'Servo', pin })
      }
      if (name.startsWith('servoBlock_')) this.objects.set(name, { className: 'Servo' })
      if (name === 'lc') this.objects.set(name, { className: 'LedControl' })
      return
    }
    if (typeName === 'Servo') {
      this.objects.set(name, { className: 'Servo' })
      return
    }
    if (typeName === 'LiquidCrystal_I2C') {
      const address = args[0]?.kind === 'lit' && typeof args[0].value === 'number' ? args[0].value : 39
      const columns = args[1]?.kind === 'lit' && typeof args[1].value === 'number' ? args[1].value : 16
      this.objects.set(name, { className: 'LiquidCrystal_I2C', address, columns })
      return
    }
    if (typeName === 'ab_EEPROMClass') return // Helper généré (`static ab_EEPROMClass EEPROM;`).
    this.untranslatable(item.line, 'bibliothèque tierce')
  }

  /* ---------------- déclarations ---------------- */

  private translateDecl(stmt: Extract<Stmt, { kind: 'decl' }>, parent: Block | null): Block | null {
    const line = stmt.line
    if (HELPER_GLOBALS.has(stmt.name)) {
      this.info.push(`Variable d’état générée ignorée : ${stmt.name} (ligne ${line}).`)
      return null
    }
    if (stmt.name === 'ABS_MODEL') {
      this.info.push(`Modèle de blocs embarqué ignoré : ABS_MODEL (ligne ${line}).`)
      return null
    }
    if (stmt.name.startsWith('matrix_')) {
      // Le tableau de bytes est retenu : si le motif n'est pas un préréglage,
      // il sert à reconstruire la grille `matrix_custom` au lieu de la perdre.
      const rows = this.decodeMatrixRows(stmt)
      if (rows) this.matrixArrays.set(stmt.name, rows)
      this.info.push(`Motif de matrice généré ignoré : ${stmt.name} (ligne ${line}).`)
      return null
    }
    if (stmt.isVolatile) throw new Untranslatable('volatile non supporté')
    if (!TYPE_SET.has(stmt.type)) throw new Untranslatable('type non supporté')
    const type = stmt.type as ParameterDataType
    const name = this.cleanName(stmt.name, line)
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) || RESERVED.has(name)) throw new Untranslatable('nom de symbole invalide')
    if (this.symbols.has(name)) throw new Untranslatable('symbole déjà déclaré')
    if (stmt.arraySize !== null || stmt.arrayInit !== null) {
      return this.translateArrayDecl(stmt, type, name, parent)
    }
    let value: FieldValue = 0
    if (stmt.init) {
      const init = this.toField(stmt.init)
      if (init.type === 'string' || init.type === null) throw new Untranslatable('type incompatible')
      if (!this.literalOrTypedAssignable(init, type)) throw new Untranslatable('type incompatible')
      value = init.value
    }
    const kind = stmt.isConst ? 'constant' : 'variable'
    this.symbols.set(name, { kind: kind === 'constant' ? 'constant' : 'variable', type })
    if (kind === 'constant' && typeof value === 'number') this.constLiterals.set(name, value)
    const block = this.mk(kind, { mode: 'init', name, dataType: type, value }, [])
    block.parentId = parent?.id ?? null
    return block
  }

  private translateArrayDecl(stmt: Extract<Stmt, { kind: 'decl' }>, type: ParameterDataType, name: string, parent: Block | null): Block | null {
    const line = stmt.line
    let size = 0
    if (stmt.arraySize) {
      const parsed = this.toField(stmt.arraySize)
      if (typeof parsed.value !== 'number' || !Number.isInteger(parsed.value) || parsed.value < 1 || parsed.value > 64) {
        throw new Untranslatable('taille de tableau invalide')
      }
      size = parsed.value
    } else if (stmt.arrayInit) {
      size = stmt.arrayInit.length
    } else {
      throw new Untranslatable('taille de tableau manquante')
    }
    if (stmt.arrayInit?.length) {
      this.warn(line, `Valeurs initiales du tableau « ${name} » non reprises (le générateur émet un tableau vide).`)
    }
    if (this.symbols.has(name)) throw new Untranslatable('symbole déjà déclaré')
    this.symbols.set(name, { kind: 'variable', type: 'int' })
    void type
    const block = this.mk('array_data', { mode: 'declare', name, size, index: 0, value: 0 }, [])
    block.parentId = parent?.id ?? null
    return block
  }

  /**
   * Décode un tableau `matrix_<nom>_<n>[8]` généré : 8 octets, littéraux
   * numériques ou binaires `Bxxxxxxxx` (bit de poids fort = pixel de gauche).
   * Retourne null si la forme ne correspond pas.
   */
  private decodeMatrixRows(stmt: Extract<Stmt, { kind: 'decl' }>): number[] | null {
    if (!stmt.arrayInit || stmt.arrayInit.length !== 8) return null
    const rows: number[] = []
    for (const entry of stmt.arrayInit) {
      if (entry.kind === 'lit' && typeof entry.value === 'number' &&
        Number.isInteger(entry.value) && entry.value >= 0 && entry.value <= 255) {
        rows.push(entry.value)
      } else if (entry.kind === 'ident' && /^B[01]{8}$/.test(entry.name)) {
        rows.push(Number.parseInt(entry.name.slice(1), 2))
      } else {
        return null
      }
    }
    return rows
  }

  /* ---------------- listes d'instructions ---------------- */

  private translateList(stmts: Stmt[], parent: Block): Block[] {
    const out: Block[] = []
    for (let i = 0; i < stmts.length; i++) {
      const stmt = stmts[i]!
      // Motif généré de la matrice LED : `lc.setIntensity(0, b); for (row…) { lc.setRow(…); }`.
      try {
        const matrix = this.tryTranslateMatrixPattern(stmts, i, parent)
        if (matrix) { out.push(matrix.block); i += matrix.consumed - 1; continue }
      } catch (error) {
        if (!(error instanceof Untranslatable)) throw error
        // Le motif ne correspond pas : traduction ordinaire de l'instruction.
      }
      try {
        const translated = this.translateStatement(stmt, parent)
        for (const block of translated) block.parentId = parent.id
        out.push(...translated)
      } catch (error) {
        if (error instanceof Untranslatable) this.untranslatable(stmt.line, error.reason)
        else throw error
      }
    }
    return out
  }

  private translateStatement(stmt: Stmt, parent: Block): Block[] {
    switch (stmt.kind) {
      case 'unsupported': throw new Untranslatable(stmt.reason)
      case 'empty': return []
      case 'decl': {
        const block = this.translateDecl(stmt, parent)
        return block ? [block] : []
      }
      case 'expr': return this.translateExprStatement(stmt.expr, parent)
      case 'if': return this.translateIf(stmt, parent)
      case 'for': return [this.translateFor(stmt, parent)]
      case 'while': return [this.translateWhile(stmt, parent)]
      case 'switch': return [this.translateSwitch(stmt, parent)]
      case 'break':
      case 'continue': {
        // `break` structurel d'un `case` (au niveau du switch, pas dans une
        // boucle imbriquée) : émis par le générateur, pas un bloc.
        const switchDepth = this.switchLoopDepths[this.switchLoopDepths.length - 1]
        if (stmt.kind === 'break' && switchDepth !== undefined && this.loopStack.length === switchDepth) return []
        if (this.loopStack.length === 0) throw new Untranslatable('contrôle de boucle hors d’une boucle')
        return [this.mk('loop_control', { mode: stmt.kind }, [])]
      }
      case 'return': return [this.translateReturn(stmt)]
      case 'block': {
        const generated = this.tryGeneratedFor(stmt, parent)
        if (generated) return [generated]
        // Bloc nu : ses instructions sont remontées dans le parent.
        return this.translateList(stmt.body, parent)
      }
    }
  }

  private translateReturn(stmt: Extract<Stmt, { kind: 'return' }>): Block {
    if (!this.currentFunction) throw new Untranslatable('return hors d’une fonction')
    const returnType = this.currentFunction.returnType
    if (returnType === 'void') {
      if (stmt.value) throw new Untranslatable('type incompatible')
      throw new Untranslatable('return sans valeur non traduisible')
    }
    if (!stmt.value) throw new Untranslatable('valeur de retour manquante')
    const value = this.toField(stmt.value)
    if (value.type === 'string' || value.type === null || !this.literalOrTypedAssignable(value, returnType as ParameterDataType)) {
      throw new Untranslatable('type incompatible')
    }
    return this.mk('function_return', { value: value.value }, [])
  }

  /* ---------------- expressions → FieldValue ---------------- */

  /** Une valeur est-elle assignable à `type` (règle stricte SPEC-46 + littéraux contextuels) ? */
  private literalOrTypedAssignable(value: { value: FieldValue; type: ParameterDataType | 'string' | null }, type: ParameterDataType): boolean {
    if (value.type === null || value.type === 'string') return false
    if (value.type === type) return true
    if (typeof value.value === 'number') return this.numberLiteralAssignable(value.value, type)
    return false
  }

  private numberLiteralAssignable(value: number, type: ParameterDataType): boolean {
    if (type === 'bool') return value === 0 || value === 1
    if (type === 'float' || type === 'double') return Number.isFinite(value)
    if (!Number.isInteger(value)) return false
    const range = INT_RANGES[type]
    return range ? value >= range[0] && value <= range[1] : false
  }

  /** Type commun de deux opérandes numériques ; les littéraux s'adaptent, sinon stricte égalité. */
  private commonNumericType(left: Expr, right: Expr, lt: ParameterDataType | 'string' | null, rt: ParameterDataType | 'string' | null): ParameterDataType {
    if (lt === null || rt === null || lt === 'string' || rt === 'string') throw new Untranslatable('type incompatible')
    if (lt === rt) return lt
    const leftLit = left.kind === 'lit' && typeof left.value === 'number' ? left.value : null
    const rightLit = right.kind === 'lit' && typeof right.value === 'number' ? right.value : null
    if (leftLit !== null && this.numberLiteralAssignable(leftLit, rt)) return rt
    if (rightLit !== null && this.numberLiteralAssignable(rightLit, lt)) return lt
    if (leftLit !== null && rightLit !== null) {
      if (lt === 'float' || rt === 'float' || lt === 'double' || rt === 'double') return lt === 'double' || rt === 'double' ? 'double' : 'float'
      if (lt === 'unsigned long' || rt === 'unsigned long') return 'unsigned long'
      if (lt === 'long' || rt === 'long') return 'long'
      return 'int'
    }
    throw new Untranslatable('type incompatible')
  }

  toField(expr: Expr): { value: FieldValue; type: ParameterDataType | 'string' | null } {
    switch (expr.kind) {
      case 'lit': return { value: expr.value, type: expr.dataType }
      case 'ident': return this.identToField(expr)
      case 'binary': return this.binaryToField(expr)
      case 'unary': {
        if (expr.op === '!') {
          const inner = this.toField(expr.expr)
          if (inner.type !== 'bool') throw new Untranslatable('type incompatible')
          return { value: { kind: 'builtin', key: 'op_logic', args: { mode: 'not', left: inner.value, right: 0 } }, type: 'bool' }
        }
        if (expr.op === '-') {
          if (expr.expr.kind === 'lit' && typeof expr.expr.value === 'number') {
            return { value: -expr.expr.value, type: expr.expr.dataType === 'string' ? null : expr.expr.dataType }
          }
          const inner = this.toField(expr.expr)
          if (inner.type === null || inner.type === 'string') throw new Untranslatable('type incompatible')
          return { value: { kind: 'operation', operator: '-', left: 0, right: inner.value }, type: inner.type }
        }
        if (expr.op === '+') return this.toField(expr.expr)
        throw new Untranslatable('opérateur unaire non supporté')
      }
      case 'postfix': throw new Untranslatable('opérateur non traduisible en expression')
      case 'cast': {
        const inner = this.toField(expr.expr)
        if (inner.type === 'string' || inner.type === null) throw new Untranslatable('type incompatible')
        const builtin: FieldBuiltin = { kind: 'builtin', key: 'type_converter', args: { mode: expr.type, value: inner.value } }
        return { value: builtin, type: expr.type }
      }
      case 'ternary': throw new Untranslatable('opérateur ternaire non traduisible')
      case 'assign': throw new Untranslatable('affectation en expression non traduisible')
      case 'member': throw new Untranslatable('accès membre non supporté en expression')
      case 'index': return this.arrayGetToField(expr)
      case 'call': return this.callToField(expr)
    }
  }

  private identToField(expr: Extract<Expr, { kind: 'ident' }>): { value: FieldValue; type: ParameterDataType | 'string' | null } {
    const name = expr.name
    if (name in BUILTIN_CONSTANTS) return { value: BUILTIN_CONSTANTS[name]!, type: 'int' }
    if (/^A[0-5]$/.test(name)) return { value: name, type: null }
    for (const loop of this.loopStack) {
      if (loop.counterName === name) {
        return { value: { kind: 'builtin', key: 'for_counter', args: { loopId: loop.loopId } }, type: 'long' }
      }
    }
    const symbol = this.lookup(name)
    if (symbol) {
      if (symbol.kind === 'param') {
        return { value: { kind: 'parameter', functionId: symbol.functionId!, parameterId: symbol.paramId! }, type: symbol.type }
      }
      return { value: { kind: 'reference', symbol: symbol.kind === 'constant' || symbol.kind === 'define' ? 'constant' : 'variable', mode: 'use', name: isGeneratedSymbol(name) ? stripGeneratedPrefix(name) : name }, type: symbol.type }
    }
    const define = this.defines.get(name)
    if (define) return { value: { kind: 'reference', symbol: 'constant', mode: 'use', name }, type: define.type }
    throw new Untranslatable('symbole non déclaré')
  }

  private binaryToField(expr: Extract<Expr, { kind: 'binary' }>): { value: FieldValue; type: ParameterDataType | 'string' | null } {
    const { op, left, right } = expr
    if (['+', '-', '*', '/', '%'].includes(op)) {
      const l = this.toField(left)
      const r = this.toField(right)
      if (op === '+' && typeof l.value === 'string' && typeof r.value === 'string') {
        return { value: l.value + r.value, type: 'string' }
      }
      const type = this.commonNumericType(left, right, l.type, r.type)
      return { value: { kind: 'operation', operator: op as '+' | '-' | '*' | '/' | '%', left: l.value, right: r.value }, type }
    }
    if (['==', '!=', '>', '>=', '<', '<='].includes(op)) {
      const l = this.toField(left)
      const r = this.toField(right)
      this.commonNumericType(left, right, l.type, r.type)
      return { value: { kind: 'builtin', key: 'op_compare', args: { left: l.value, operator: op, right: r.value } }, type: 'bool' }
    }
    if (op === '&&' || op === '||') {
      const l = this.toField(left)
      const r = this.toField(right)
      if (l.type !== 'bool' || r.type !== 'bool') throw new Untranslatable('type incompatible')
      return { value: { kind: 'builtin', key: 'op_logic', args: { mode: op === '&&' ? 'and' : 'or', left: l.value, right: r.value } }, type: 'bool' }
    }
    if (op === '&' || op === '|') {
      const l = this.toField(left)
      const r = this.toField(right)
      this.commonNumericType(left, right, l.type, r.type)
      return { value: { kind: 'builtin', key: 'bitwise_logic', args: { mode: op === '&' ? 'and' : 'or', left: l.value, right: r.value } }, type: 'unsigned long' }
    }
    if (op === '^') throw new Untranslatable('opérateur bit à bit non supporté')
    if (op === '<<' || op === '>>') {
      const l = this.toField(left)
      const r = this.toField(right)
      if (l.type === null || l.type === 'string' || r.type === null || r.type === 'string') throw new Untranslatable('type incompatible')
      return { value: { kind: 'builtin', key: 'bit_manipulation', args: { mode: op === '<<' ? 'shl' : 'shr', value: l.value, index: r.value } }, type: 'unsigned long' }
    }
    throw new Untranslatable('opérateur non supporté')
  }

  private arrayGetToField(expr: Extract<Expr, { kind: 'index' }>): { value: FieldValue; type: ParameterDataType | 'string' | null } {
    if (expr.base.kind !== 'ident') throw new Untranslatable('accès tableau non supporté')
    const name = this.cleanName(expr.base.name, expr.line)
    const symbol = this.symbols.get(name)
    if (!symbol) throw new Untranslatable('symbole non déclaré')
    const index = this.toField(expr.index)
    if (index.type === null || index.type === 'string') throw new Untranslatable('type incompatible')
    return { value: { kind: 'builtin', key: 'array_data', args: { mode: 'get', name, size: 0, index: index.value, value: 0 } }, type: 'int' }
  }

  /** Résout une broche : littéral, `A0`–`A5`, ou constante numérique déclarée. */
  private resolvePin(expr: Expr): FieldValue {
    if (expr.kind === 'lit' && typeof expr.value === 'number') return expr.value
    if (expr.kind === 'ident') {
      if (/^A[0-5]$/.test(expr.name)) return expr.name
      const symbol = this.lookup(expr.name)
      if (symbol && (symbol.kind === 'constant' || symbol.kind === 'define')) {
        if (symbol.kind === 'define') return { kind: 'reference', symbol: 'constant', mode: 'use', name: expr.name }
        return { kind: 'reference', symbol: 'constant', mode: 'use', name: isGeneratedSymbol(expr.name) ? stripGeneratedPrefix(expr.name) : expr.name }
      }
      if (symbol?.kind === 'param') {
        return { kind: 'parameter', functionId: symbol.functionId!, parameterId: symbol.paramId! }
      }
    }
    return this.toField(expr).value
  }

  /** Résout une broche de builtin (options strictes du store) : littéral ou constante repliée. */
  private resolveBuiltinPin(expr: Expr, analog: boolean): string | number {
    if (expr.kind === 'lit' && typeof expr.value === 'number') {
      if (analog) {
        if (expr.value >= 0 && expr.value <= 5) return `A${expr.value}`
        throw new Untranslatable('broche analogique hors options')
      }
      if (expr.value >= 2 && expr.value <= 13) return expr.value
      throw new Untranslatable('broche numérique hors options')
    }
    if (expr.kind === 'ident') {
      if (analog && /^A[0-5]$/.test(expr.name)) return expr.name
      const define = this.defines.get(expr.name)
      if (define && typeof define.value === 'number') return this.resolveBuiltinPin({ kind: 'lit', value: define.value, dataType: define.type, line: expr.line }, analog)
      const symbol = this.lookup(expr.name)
      if (symbol?.kind === 'constant') {
        // Constante déclarée avec un littéral : repliée si sa valeur est connue.
        const decl = this.findConstantLiteral(expr.name)
        if (decl !== undefined) return this.resolveBuiltinPin({ kind: 'lit', value: decl, dataType: 'int', line: expr.line }, analog)
      }
      throw new Untranslatable('broche non littérale hors options')
    }
    throw new Untranslatable('broche non littérale hors options')
  }

  /** Valeur littérale d'une constante déclarée, si elle est connue. */
  private findConstantLiteral(name: string): number | undefined {
    return this.constLiterals.get(name) ?? this.constLiterals.get(stripGeneratedPrefix(name))
  }

  /**
   * Replie une valeur numérique de la forme émise par le générateur :
   * littéral, conversion `(uint8_t)`/`(int)` ou `constrain(v, lo, hi)`.
   * Retourne null si la valeur n'est pas un nombre connu.
   */
  private resolveGeneratedNumber(expr: Expr): number | null {
    if (expr.kind === 'lit' && typeof expr.value === 'number') return expr.value
    if (expr.kind === 'cast') return this.resolveGeneratedNumber(expr.expr)
    if (expr.kind === 'call' && expr.callee.kind === 'ident' && expr.callee.name === 'constrain' && expr.args.length === 3) {
      const value = this.resolveGeneratedNumber(expr.args[0]!)
      const low = this.resolveGeneratedNumber(expr.args[1]!)
      const high = this.resolveGeneratedNumber(expr.args[2]!)
      if (value === null || low === null || high === null) return null
      return Math.min(Math.max(value, low), high)
    }
    return null
  }

  private callToField(expr: Extract<Expr, { kind: 'call' }>): { value: FieldValue; type: ParameterDataType | 'string' | null } {
    const { callee, args } = expr
    if (callee.kind === 'member') return this.memberCallToField(callee, args, expr.line)
    if (callee.kind !== 'ident') throw new Untranslatable('appel non supporté')
    const name = callee.name
    if (name === 'String') {
      if (args.length !== 1) throw new Untranslatable('String() non supporté')
      return this.toField(args[0]!)
    }
    if (name.startsWith('ab_')) return this.generatedHelperToField(name, args, expr.line)
    switch (name) {
      case 'analogRead': {
        if (args.length !== 1) throw new Untranslatable('analogRead() : un argument attendu')
        const pin = this.resolveBuiltinPin(args[0]!, true)
        return { value: { kind: 'builtin', key: 'analog_read', args: { pin } }, type: 'int' }
      }
      case 'digitalRead': {
        if (args.length !== 1) throw new Untranslatable('digitalRead() : un argument attendu')
        const pin = this.resolveBuiltinPin(args[0]!, false)
        return { value: { kind: 'builtin', key: 'digital_read', args: { pin, mode: 'normal' } }, type: 'bool' }
      }
      case 'millis': {
        if (args.length) throw new Untranslatable('millis() ne prend pas d’argument')
        return { value: { kind: 'builtin', key: 'time_millis', args: { mode: 'now', from: 0 } }, type: 'unsigned long' }
      }
      case 'micros': {
        if (args.length) throw new Untranslatable('micros() ne prend pas d’argument')
        return { value: { kind: 'builtin', key: 'time_micros', args: { mode: 'now', from: 0 } }, type: 'unsigned long' }
      }
      case 'map': {
        if (args.length !== 5) throw new Untranslatable('map() : cinq arguments attendus')
        const values = args.map(a => this.toField(a))
        return { value: { kind: 'builtin', key: 'op_map', args: { mode: 'long', value: values[0]!.value, inMin: values[1]!.value, inMax: values[2]!.value, outMin: values[3]!.value, outMax: values[4]!.value } }, type: 'long' }
      }
      case 'random': {
        if (args.length === 1) {
          const max = this.toField(args[0]!)
          return { value: { kind: 'builtin', key: 'random_number', args: { mode: 'max', min: 0, max: max.value } }, type: 'long' }
        }
        if (args.length === 2) {
          const min = this.toField(args[0]!)
          const max = this.toField(args[1]!)
          return { value: { kind: 'builtin', key: 'random_number', args: { mode: 'range', min: min.value, max: max.value } }, type: 'long' }
        }
        throw new Untranslatable('random() : un ou deux arguments attendus')
      }
      case 'abs': case 'sqrt': case 'round': {
        if (args.length !== 1) throw new Untranslatable(`${name}() : un argument attendu`)
        const value = this.toField(args[0]!)
        return { value: { kind: 'builtin', key: 'math_function', args: { mode: name, value: value.value, other: 0 } }, type: 'float' }
      }
      case 'min': case 'max': case 'pow': {
        if (args.length !== 2) throw new Untranslatable(`${name}() : deux arguments attendus`)
        const value = this.toField(args[0]!)
        const other = this.toField(args[1]!)
        return { value: { kind: 'builtin', key: 'math_function', args: { mode: name, value: value.value, other: other.value } }, type: 'float' }
      }
      case 'constrain': {
        if (args.length !== 3) throw new Untranslatable('constrain() : trois arguments attendus')
        const value = this.toField(args[0]!)
        const min = this.toField(args[1]!)
        const max = this.toField(args[2]!)
        const mode = value.type === 'float' || value.type === 'double' ? 'float' : 'long'
        return { value: { kind: 'builtin', key: 'constrain_value', args: { mode, value: value.value, min: min.value, max: max.value } }, type: mode === 'float' ? 'float' : 'long' }
      }
      case 'pulseIn': {
        if (args.length < 2 || args.length > 3) throw new Untranslatable('pulseIn() : deux ou trois arguments attendus')
        const pin = this.resolveBuiltinPin(args[0]!, false)
        const mode = args[1]!.kind === 'ident' && args[1]!.name === 'LOW' ? 'LOW' : 'HIGH'
        const timeout = args[2] ? this.toField(args[2]).value : 1000000
        return { value: { kind: 'builtin', key: 'pulse_measure', args: { mode, pin, timeout } }, type: 'unsigned long' }
      }
      case 'bitRead': case 'bitSet': case 'bitClear': case 'bitWrite': {
        if (args.length < 2 || args.length > 3) throw new Untranslatable(`${name}() : arguments invalides`)
        const value = this.toField(args[0]!)
        const index = this.toField(args[1]!)
        const mode = name === 'bitRead' ? 'read' : name === 'bitSet' ? 'set' : name === 'bitClear' ? 'clear' : 'toggle'
        const extra = name === 'bitWrite' && args[2] ? this.toField(args[2]!) : null
        void extra
        return { value: { kind: 'builtin', key: 'bit_manipulation', args: { mode, value: value.value, index: index.value } }, type: mode === 'read' ? 'bool' : 'unsigned long' }
      }
      case 'delayMicroseconds': throw new Untranslatable('delayMicroseconds() non supporté')
      case 'delay': case 'pinMode': case 'digitalWrite': case 'analogWrite': case 'tone': case 'noTone':
        throw new Untranslatable('appel sans effet en expression')
      default: {
        const fn = this.lookupFunction(name)
        if (!fn) throw new Untranslatable('fonction inconnue')
        if (fn.returnType === 'void') throw new Untranslatable('fonction void sans valeur de retour')
        if (args.length !== fn.params.length) throw new Untranslatable('nombre d’arguments incorrect')
        const callArgs: Record<string, FieldValue> = {}
        for (let i = 0; i < fn.params.length; i++) {
          const param = fn.params[i]!
          const arg = this.toField(args[i]!)
          if (arg.type === 'string' || arg.type === null || !this.literalOrTypedAssignable(arg, param.type)) {
            throw new Untranslatable('type incompatible')
          }
          callArgs[`arg_${param.id}`] = arg.value
        }
        return { value: { kind: 'function', functionId: fn.blockId, args: callArgs }, type: fn.returnType as ParameterDataType }
      }
    }
  }

  private generatedHelperToField(name: string, args: Expr[], line: number): { value: FieldValue; type: ParameterDataType | 'string' | null } {
    switch (name) {
      case 'ab_debounce': {
        if (args.length !== 4) throw new Untranslatable('ab_debounce() : quatre arguments attendus')
        const pin = this.resolveBuiltinPin(args[0]!, false)
        const activeLevel = args[1]!.kind === 'lit' && args[1]!.value === 1 ? 'HIGH' : 'LOW'
        const interval = this.toField(args[2]!)
        const modeNum = args[3]!.kind === 'lit' ? args[3]!.value : 0
        const mode = modeNum === 1 ? 'pressed' : modeNum === 2 ? 'released' : 'state'
        return { value: { kind: 'builtin', key: 'button_debounce', args: { mode, pin, activeLevel, interval: interval.value } }, type: 'bool' }
      }
      case 'ab_mapFloat': case 'ab_mapDouble': {
        if (args.length !== 5) throw new Untranslatable(`${name}() : cinq arguments attendus`)
        const values = args.map(a => this.toField(a))
        const mode = name === 'ab_mapFloat' ? 'float' : 'double'
        return { value: { kind: 'builtin', key: 'op_map', args: { mode, value: values[0]!.value, inMin: values[1]!.value, inMax: values[2]!.value, outMin: values[3]!.value, outMax: values[4]!.value } }, type: mode }
      }
      case 'ab_stepperBusy': {
        if (args.length) throw new Untranslatable('ab_stepperBusy() ne prend pas d’argument')
        return { value: { kind: 'builtin', key: 'stepper_motor', args: { mode: 'busy', stepPin: 4, dirPin: 5, steps: 0, speed: 200 } }, type: 'bool' }
      }
      case 'ab_i2cRead': {
        if (args.length !== 1) throw new Untranslatable('ab_i2cRead() : un argument attendu')
        const address = this.resolveGeneratedNumber(args[0]!) ?? this.toField(args[0]!).value
        return { value: { kind: 'builtin', key: 'i2c_bus', args: { mode: 'read', address, value: 0 } }, type: 'int' }
      }
      case 'ab_spiTransfer': {
        if (args.length !== 1) throw new Untranslatable('ab_spiTransfer() : un argument attendu')
        const value = this.toField(args[0]!)
        return { value: { kind: 'builtin', key: 'spi_bus', args: { mode: 'transfer', value: value.value, clockMode: 0 } }, type: 'byte' }
      }
      case 'ab_irqRead': {
        if (args.length !== 1) throw new Untranslatable('ab_irqRead() : un argument attendu')
        const pin = this.resolveBuiltinPin(args[0]!, false)
        return { value: { kind: 'builtin', key: 'external_interrupt', args: { mode: 'count', pin, edge: 'RISING' } }, type: 'unsigned long' }
      }
      case 'ab_ultrasonic': {
        if (args.length !== 4) throw new Untranslatable('ab_ultrasonic() : quatre arguments attendus')
        const trig = this.resolvePin(args[0]!)
        const echo = this.resolvePin(args[1]!)
        const timeout = this.toField(args[2]!)
        const modeNum = args[3]!.kind === 'lit' ? args[3]!.value : 0
        const mode = modeNum === 1 ? 'mm' : modeNum === 2 ? 'inches' : 'cm'
        return { value: { kind: 'builtin', key: 'ultrasonic_distance', args: { mode, trig, echo, timeout: timeout.value } }, type: 'long' }
      }
      case 'ab_joystick': {
        if (args.length !== 5) throw new Untranslatable('ab_joystick() : cinq arguments attendus')
        const modeNum = args[0]!.kind === 'lit' ? args[0]!.value : 0
        const mode = modeNum === 1 ? 'y' : modeNum === 2 ? 'direction' : modeNum === 3 ? 'button' : modeNum === 4 ? 'angle' : 'x'
        const xPin = this.toField(args[1]!).value
        const yPin = this.toField(args[2]!).value
        const buttonPin = this.resolvePin(args[3]!)
        const deadzone = this.toField(args[4]!)
        return { value: { kind: 'builtin', key: 'analog_joystick', args: { mode, xPin, yPin, buttonPin, deadzone: deadzone.value } }, type: mode === 'button' ? 'bool' : mode === 'angle' ? 'float' : 'int' }
      }
      case 'ab_encoder': {
        if (args.length !== 3) throw new Untranslatable('ab_encoder() : trois arguments attendus')
        const pinA = this.resolvePin(args[0]!)
        const pinB = this.resolvePin(args[1]!)
        const modeNum = args[2]!.kind === 'lit' ? args[2]!.value : 0
        const mode = modeNum === 1 ? 'direction' : modeNum === 2 ? 'increment' : 'position'
        return { value: { kind: 'builtin', key: 'rotary_encoder', args: { mode, pinA, pinB } }, type: 'long' }
      }
      default: throw new Untranslatable('helper généré non reconnu')
    }
    void line
  }

  private memberCallToField(member: Extract<Expr, { kind: 'member' }>, args: Expr[], line: number): { value: FieldValue; type: ParameterDataType | 'string' | null } {
    const { obj, prop } = member
    if (obj.kind === 'ident' && obj.name === 'Serial') {
      if (prop === 'available' && args.length === 0) {
        return { value: { kind: 'builtin', key: 'serial_available', args: { mode: 'count' } }, type: 'int' }
      }
      if (prop === 'read' && args.length === 0) {
        return { value: { kind: 'builtin', key: 'serial_read', args: { mode: 'read' } }, type: 'int' }
      }
      throw new Untranslatable('appel Serial non supporté')
    }
    if (obj.kind === 'ident' && obj.name === 'EEPROM') {
      if (prop === 'read' && args.length === 1) {
        const address = this.toField(args[0]!)
        return { value: { kind: 'builtin', key: 'eeprom_memory', args: { mode: 'read', address: address.value, value: 0 } }, type: 'int' }
      }
      throw new Untranslatable('appel EEPROM non supporté en expression')
    }
    throw new Untranslatable('bibliothèque tierce')
    void line
  }

  /* ---------------- instructions : appels ---------------- */

  private translateExprStatement(expr: Expr, parent: Block): Block[] {
    if (expr.kind === 'assign' && expr.target.kind === 'ident' && HELPER_GLOBALS.has(expr.target.name)) {
      this.info.push(`Affectation générée ignorée : ${expr.target.name} (ligne ${expr.line}).`)
      return []
    }
    if (expr.kind === 'assign') return [this.translateAssign(expr, parent)]
    if (expr.kind === 'postfix' && (expr.op === '++' || expr.op === '--')) {
      return [this.translateIncrement(expr.expr, expr.op, expr.line, parent)]
    }
    if (expr.kind === 'unary' && (expr.op === '++' || expr.op === '--')) {
      return [this.translateIncrement(expr.expr, expr.op, expr.line, parent)]
    }
    if (expr.kind === 'call') return this.translateCallStatement(expr, parent)
    throw new Untranslatable('instruction non traduisible')
  }

  private translateAssign(expr: Extract<Expr, { kind: 'assign' }>, parent: Block): Block {
    const { target, op, value } = expr
    if (target.kind === 'index' && target.base.kind === 'ident') {
      const name = this.cleanName(target.base.name, expr.line)
      if (!this.symbols.has(name)) throw new Untranslatable('symbole non déclaré')
      if (op !== '=') throw new Untranslatable('affectation composée sur tableau non supportée')
      const index = this.toField(target.index)
      const val = this.toField(value)
      if (index.type === null || index.type === 'string' || val.type === null || val.type === 'string') throw new Untranslatable('type incompatible')
      return this.mk('array_data', { mode: 'set', name, size: 0, index: index.value, value: val.value }, [])
    }
    if (target.kind !== 'ident') throw new Untranslatable('cible d’affectation non supportée')
    const name = this.cleanName(target.name, expr.line)
    const symbol = this.symbols.get(name)
    if (!symbol) throw new Untranslatable('symbole non déclaré')
    if (symbol.kind === 'constant' || symbol.kind === 'define') throw new Untranslatable('constante non modifiable')
    if (symbol.kind === 'param') throw new Untranslatable('paramètre non modifiable')
    let field: { value: FieldValue; type: ParameterDataType | 'string' | null }
    if (op === '=') {
      field = this.toField(value)
    } else if (['+=', '-=', '*=', '/=', '%='].includes(op)) {
      const rhs = this.toField(value)
      const lhs: { value: FieldValue; type: ParameterDataType | 'string' | null } = {
        value: { kind: 'reference', symbol: 'variable', mode: 'use', name }, type: symbol.type,
      }
      const operator = op[0] as '+' | '-' | '*' | '/' | '%'
      const type = this.commonNumericType(
        { kind: 'ident', name, line: expr.line }, value, lhs.type, rhs.type)
      field = { value: { kind: 'operation', operator, left: lhs.value, right: rhs.value }, type }
    } else {
      throw new Untranslatable('affectation composée non supportée')
    }
    if (field.type === 'string' || field.type === null || !this.literalOrTypedAssignable(field, symbol.type)) {
      throw new Untranslatable('type incompatible')
    }
    const block = this.mk('variable', { mode: 'assign', name, dataType: symbol.type, value: field.value }, [])
    block.parentId = parent.id
    return block
  }

  private translateIncrement(target: Expr, op: '++' | '--', line: number, parent: Block): Block {
    if (target.kind !== 'ident') throw new Untranslatable('incrément non supporté')
    const name = this.cleanName(target.name, line)
    const symbol = this.symbols.get(name)
    if (!symbol) throw new Untranslatable('symbole non déclaré')
    if (symbol.kind !== 'variable') throw new Untranslatable('constante non modifiable')
    const block = this.mk('variable', {
      mode: 'assign', name, dataType: symbol.type,
      value: { kind: 'operation', operator: op === '++' ? '+' : '-', left: { kind: 'reference', symbol: 'variable', mode: 'use', name }, right: 1 },
    }, [])
    block.parentId = parent.id
    return block
  }

  private translateCallStatement(expr: Extract<Expr, { kind: 'call' }>, parent: Block): Block[] {
    const { callee, args } = expr
    if (callee.kind === 'member') return this.translateMemberCall(callee, args, expr.line, parent)
    if (callee.kind !== 'ident') throw new Untranslatable('appel non supporté')
    const name = callee.name
    if (GLUE_CALLS.has(name)) {
      this.info.push(`Appel de colle généré ignoré : ${name}() (ligne ${expr.line}).`)
      return []
    }
    if (name.startsWith('ab_')) return this.translateGeneratedHelperCall(name, args, expr.line, parent)
    switch (name) {
      case 'pinMode': {
        if (args.length !== 2) throw new Untranslatable('pinMode() : deux arguments attendus')
        const pin = this.resolvePin(args[0]!)
        const modeArg = args[1]!
        const mode = modeArg.kind === 'ident' ? modeArg.name : this.toField(modeArg).value
        if (mode !== 'OUTPUT' && mode !== 'INPUT' && mode !== 'INPUT_PULLUP') throw new Untranslatable('mode pinMode non supporté')
        this.warnOffOption('pin_mode', 'pin', pin, expr.line)
        return [this.mk('pin_mode', { pin, mode }, [])]
      }
      case 'digitalWrite': {
        if (args.length !== 2) throw new Untranslatable('digitalWrite() : deux arguments attendus')
        const pin = this.resolvePin(args[0]!)
        const stateArg = args[1]!
        const state = stateArg.kind === 'ident' && (stateArg.name === 'HIGH' || stateArg.name === 'LOW')
          ? stateArg.name : this.toField(stateArg).value
        if (state !== 'HIGH' && state !== 'LOW' && typeof state !== 'object') throw new Untranslatable('état digitalWrite non supporté')
        this.warnOffOption('digital_write', 'pin', pin, expr.line)
        return [this.mk('digital_write', { pin, state }, [])]
      }
      case 'analogWrite': {
        if (args.length !== 2) throw new Untranslatable('analogWrite() : deux arguments attendus')
        const pin = this.resolvePin(args[0]!)
        const val = this.toField(args[1]!)
        if (val.type === 'string' || val.type === null) throw new Untranslatable('type incompatible')
        if (typeof val.value === 'number' && (val.value < 0 || val.value > 255)) {
          this.warn(expr.line, `Valeur analogWrite ${val.value} hors plage 0–255 (conservée).`)
        }
        this.warnOffOption('analog_write', 'pin', pin, expr.line)
        return [this.mk('analog_write', { pin, val: val.value }, [])]
      }
      case 'delay': {
        if (args.length !== 1) throw new Untranslatable('delay() : un argument attendu')
        const ms = this.toField(args[0]!)
        if (ms.type === 'string' || ms.type === null) throw new Untranslatable('type incompatible')
        return [this.mk('delay', { ms: ms.value }, [])]
      }
      case 'delayMicroseconds': throw new Untranslatable('delayMicroseconds() non supporté')
      case 'analogRead': case 'digitalRead': case 'millis': case 'micros': case 'map':
      case 'random': case 'abs': case 'min': case 'max': case 'sqrt': case 'pow': case 'round':
      case 'constrain': case 'pulseIn': case 'bitRead': case 'bitSet': case 'bitClear': case 'bitWrite':
        throw new Untranslatable('valeur ignorée')
      case 'tone': {
        if (args.length < 2 || args.length > 3) throw new Untranslatable('tone() : deux ou trois arguments attendus')
        const pin = this.resolvePin(args[0]!)
        const frequency = this.toField(args[1]!)
        const duration = args[2] ? this.toField(args[2]!) : null
        this.warnOffOption('buzzer', 'pin', pin, expr.line)
        return [this.mk('buzzer', { pin, mode: duration ? 'timed' : 'continuous', frequency: frequency.value, duration: duration ? duration.value : 500 }, [])]
      }
      case 'noTone': {
        if (args.length !== 1) throw new Untranslatable('noTone() : un argument attendu')
        const pin = this.resolvePin(args[0]!)
        return [this.mk('buzzer', { pin, mode: 'stop', frequency: 440, duration: 500 }, [])]
      }
      default: {
        const fn = this.lookupFunction(name)
        if (!fn) throw new Untranslatable('fonction inconnue')
        if (args.length !== fn.params.length) throw new Untranslatable('nombre d’arguments incorrect')
        const fields: Block['fields'] = { functionId: fn.blockId }
        for (let i = 0; i < fn.params.length; i++) {
          const param = fn.params[i]!
          const arg = this.toField(args[i]!)
          if (arg.type === 'string' || arg.type === null || !this.literalOrTypedAssignable(arg, param.type)) {
            throw new Untranslatable('type incompatible')
          }
          fields[`arg_${param.id}`] = arg.value
        }
        return [this.mk('function_call', fields, [])]
      }
    }
  }

  private translateGeneratedHelperCall(name: string, args: Expr[], line: number, parent: Block): Block[] {
    void parent
    switch (name) {
      case 'ab_stepperBegin': {
        if (args.length !== 2) throw new Untranslatable('ab_stepperBegin() : deux arguments attendus')
        return [this.mk('stepper_motor', { mode: 'setup', stepPin: this.resolvePin(args[0]!), dirPin: this.resolvePin(args[1]!), steps: 0, speed: 200 }, [])]
      }
      case 'ab_stepperSetSpeed': {
        if (args.length !== 1) throw new Untranslatable('ab_stepperSetSpeed() : un argument attendu')
        return [this.mk('stepper_motor', { mode: 'speed', stepPin: 4, dirPin: 5, steps: 0, speed: this.toField(args[0]!).value }, [])]
      }
      case 'ab_stepperBusy': throw new Untranslatable('ab_stepperBusy() sans effet en instruction')
      case 'ab_lcdBegin': {
        if (args.length !== 2) throw new Untranslatable('ab_lcdBegin() : deux arguments attendus')
        const address = this.resolveGeneratedNumber(args[0]!) ?? this.toField(args[0]!).value
        const columns = this.resolveGeneratedNumber(args[1]!) ?? this.toField(args[1]!).value
        return [this.mk('lcd_i2c', { mode: 'begin', address, columns, message: '', column: 0, row: 0, state: 'on' }, [])]
      }
      case 'ab_lcdPrint': {
        if (args.length !== 1) throw new Untranslatable('ab_lcdPrint() : un argument attendu')
        const message = this.reconstructSerialMessage(args[0]!) ?? this.toField(args[0]!).value
        return [this.mk('lcd_i2c', { mode: 'print', address: 39, columns: 16, message, column: 0, row: 0, state: 'on' }, [])]
      }
      case 'ab_lcdCursor': {
        if (args.length !== 2) throw new Untranslatable('ab_lcdCursor() : deux arguments attendus')
        const column = this.resolveGeneratedNumber(args[0]!) ?? this.toField(args[0]!).value
        const row = this.resolveGeneratedNumber(args[1]!) ?? this.toField(args[1]!).value
        return [this.mk('lcd_i2c', { mode: 'cursor', address: 39, columns: 16, message: '', column, row, state: 'on' }, [])]
      }
      case 'ab_lcdCommand': {
        if (args.length === 1 && args[0]!.kind === 'lit' && args[0]!.value === 1) {
          return [this.mk('lcd_i2c', { mode: 'clear', address: 39, columns: 16, message: '', column: 0, row: 0, state: 'on' }, [])]
        }
        throw new Untranslatable('ab_lcdCommand() non supporté')
      }
      case 'ab_lcdBacklight': {
        if (args.length !== 1) throw new Untranslatable('ab_lcdBacklight() : un argument attendu')
        const on = args[0]!.kind === 'lit' ? args[0]!.value !== 0 : true
        return [this.mk('lcd_i2c', { mode: 'backlight', address: 39, columns: 16, message: '', column: 0, row: 0, state: on ? 'on' : 'off' }, [])]
      }
      case 'ab_wsBegin': {
        if (args.length !== 1) throw new Untranslatable('ab_wsBegin() : un argument attendu')
        return [this.mk('neopixel_strip', { mode: 'begin', count: this.toField(args[0]!).value, index: 0, red: 0, green: 0, blue: 0, brightness: 255 }, [])]
      }
      case 'ab_wsPixel': {
        if (args.length !== 4) throw new Untranslatable('ab_wsPixel() : quatre arguments attendus')
        return [this.mk('neopixel_strip', { mode: 'pixel', count: 8, index: this.toField(args[0]!).value, red: this.toField(args[1]!).value, green: this.toField(args[2]!).value, blue: this.toField(args[3]!).value, brightness: 255 }, [])]
      }
      case 'ab_wsShow': return [this.mk('neopixel_strip', { mode: 'show', count: 8, index: 0, red: 0, green: 0, blue: 0, brightness: 255 }, [])]
      case 'ab_wsClear': return [this.mk('neopixel_strip', { mode: 'clear', count: 8, index: 0, red: 0, green: 0, blue: 0, brightness: 255 }, [])]
      case 'ab_wsRainbow': return [this.mk('neopixel_strip', { mode: 'rainbow', count: 8, index: 0, red: 0, green: 0, blue: 0, brightness: 255 }, [])]
      case 'ab_spiBegin': return [this.mk('spi_bus', { mode: 'begin', value: 0, clockMode: 0 }, [])]
      case 'ab_spiEnd': return [this.mk('spi_bus', { mode: 'end', value: 0, clockMode: 0 }, [])]
      case 'ab_spiMode': {
        if (args.length !== 1) throw new Untranslatable('ab_spiMode() : un argument attendu')
        return [this.mk('spi_bus', { mode: 'configure', value: 0, clockMode: this.toField(args[0]!).value }, [])]
      }
      case 'ab_spiTransfer': throw new Untranslatable('ab_spiTransfer() sans effet en instruction')
      case 'ab_irqAttach': {
        if (args.length !== 2) throw new Untranslatable('ab_irqAttach() : deux arguments attendus')
        const pin = this.resolveBuiltinPin(args[0]!, false)
        const edgeNum = args[1]!.kind === 'lit' ? args[1]!.value : 3
        const edge = edgeNum === 0 ? 'LOW' : edgeNum === 1 ? 'CHANGE' : edgeNum === 2 ? 'FALLING' : 'RISING'
        return [this.mk('external_interrupt', { mode: 'attach', pin, edge }, [])]
      }
      case 'ab_irqDetach': {
        if (args.length !== 1) throw new Untranslatable('ab_irqDetach() : un argument attendu')
        return [this.mk('external_interrupt', { mode: 'detach', pin: this.resolveBuiltinPin(args[0]!, false), edge: 'RISING' }, [])]
      }
      case 'ab_shiftWrite': {
        if (args.length !== 4) throw new Untranslatable('ab_shiftWrite() : quatre arguments attendus')
        return [this.mk('shift_register', { mode: 'write', dataPin: this.resolvePin(args[0]!), clockPin: this.resolvePin(args[1]!), latchPin: this.resolvePin(args[2]!), value: this.toField(args[3]!).value, index: 0 }, [])]
      }
      case 'ab_stateChange': {
        if (args.length !== 1) throw new Untranslatable('ab_stateChange() : un argument attendu')
        return [this.mk('state_transition', { mode: 'set', state: this.toField(args[0]!).value }, [])]
      }
      case 'ab_encoderReset': {
        if (args.length !== 1) throw new Untranslatable('ab_encoderReset() : un argument attendu')
        return [this.mk('rotary_encoder', { mode: 'reset', pinA: this.resolvePin(args[0]!), pinB: 3 }, [])]
      }
      case 'ab_debounce': throw new Untranslatable('ab_debounce() sans effet en instruction')
      default: throw new Untranslatable('helper généré non reconnu')
    }
    void line
  }

  private translateMemberCall(member: Extract<Expr, { kind: 'member' }>, args: Expr[], line: number, parent: Block): Block[] {
    void parent
    const { obj, prop } = member
    if (obj.kind === 'ident' && obj.name === 'Serial') {
      if (prop === 'begin' && args.length === 1) {
        const baud = this.toField(args[0]!)
        if (typeof baud.value === 'number' && ![9600, 115200].includes(baud.value)) {
          this.warn(line, `Débit série ${baud.value} bauds hors des options proposées (conservé).`)
        }
        return [this.mk('serial_begin', { baud: baud.value }, [])]
      }
      if ((prop === 'print' || prop === 'println') && args.length === 1) {
        const message = this.reconstructSerialMessage(args[0]!) ?? this.toField(args[0]!).value
        return [this.mk('serial_print', { msg: message }, [])]
      }
      if ((prop === 'available' || prop === 'read') && args.length === 0) {
        throw new Untranslatable('valeur ignorée')
      }
      throw new Untranslatable('appel Serial non supporté')
    }
    if (obj.kind === 'ident' && obj.name === 'EEPROM') {
      if (args.length < 1 || args.length > 2) throw new Untranslatable('appel EEPROM : arguments invalides')
      const address = this.toField(args[0]!)
      if (prop === 'read') throw new Untranslatable('valeur ignorée')
      if (prop === 'write' || prop === 'update') {
        if (args.length !== 2) throw new Untranslatable('appel EEPROM : deux arguments attendus')
        return [this.mk('eeprom_memory', { mode: prop, address: address.value, value: this.toField(args[1]!).value }, [])]
      }
      if (prop === 'get') {
        this.warn(line, 'EEPROM.get traduit comme une lecture (sémantique multi-octets approchée).')
        return [this.mk('eeprom_memory', { mode: 'read', address: address.value, value: 0 }, [])]
      }
      if (prop === 'put') {
        this.warn(line, 'EEPROM.put traduit comme une écriture (sémantique multi-octets approchée).')
        if (args.length !== 2) throw new Untranslatable('appel EEPROM : deux arguments attendus')
        return [this.mk('eeprom_memory', { mode: 'write', address: address.value, value: this.toField(args[1]!).value }, [])]
      }
      throw new Untranslatable('appel EEPROM non supporté')
    }
    if (obj.kind === 'ident' && obj.name === 'Wire') {
      if (prop === 'begin' && args.length === 0) {
        return [this.mk('i2c_bus', { mode: 'begin', address: 72, value: 0 }, [])]
      }
      if (prop === 'beginTransmission' && args.length === 1) {
        this.pendingI2c = { address: this.resolveGeneratedNumber(args[0]!) ?? this.toField(args[0]!).value, value: 0 }
        return []
      }
      if (prop === 'write' && args.length === 1) {
        if (!this.pendingI2c) throw new Untranslatable('Wire.write sans beginTransmission')
        this.pendingI2c.value = this.toField(args[0]!).value
        return []
      }
      if (prop === 'endTransmission' && args.length === 0) {
        if (!this.pendingI2c) throw new Untranslatable('Wire.endTransmission sans beginTransmission')
        const pending = this.pendingI2c
        this.pendingI2c = null
        return [this.mk('i2c_bus', { mode: 'write', address: pending.address, value: pending.value }, [])]
      }
      if (prop === 'requestFrom' || prop === 'available' || prop === 'read') {
        throw new Untranslatable('appel Wire non supporté')
      }
      throw new Untranslatable('appel Wire non supporté')
    }
    if (obj.kind === 'ident') {
      const object = this.objects.get(obj.name)
      if (object?.className === 'Servo') {
        if (prop === 'attach' && args.length === 1) {
          object.pin = this.resolvePin(args[0]!)
          return []
        }
        if (prop === 'write' && args.length === 1) {
          if (object.pin === undefined) throw new Untranslatable('servo sans attach() préalable')
          const angle = this.toField(args[0]!)
          this.warnOffOption('servo_write', 'pin', object.pin, line)
          return [this.mk('servo_write', { pin: object.pin, angle: angle.value }, [])]
        }
        throw new Untranslatable('appel Servo non supporté')
      }
      if (object?.className === 'LiquidCrystal_I2C') {
        const address = object.address ?? 39
        const columns = object.columns ?? 16
        const base = { address, columns, message: '', column: 0, row: 0, state: 'on' }
        if ((prop === 'init' || prop === 'begin') && args.length <= 2) {
          return [this.mk('lcd_i2c', { ...base, mode: 'begin' }, [])]
        }
        if (prop === 'backlight' && args.length === 0) return [this.mk('lcd_i2c', { ...base, mode: 'backlight', state: 'on' }, [])]
        if (prop === 'noBacklight' && args.length === 0) return [this.mk('lcd_i2c', { ...base, mode: 'backlight', state: 'off' }, [])]
        if (prop === 'clear' && args.length === 0) return [this.mk('lcd_i2c', { ...base, mode: 'clear' }, [])]
        if (prop === 'home' && args.length === 0) return [this.mk('lcd_i2c', { ...base, mode: 'cursor', column: 0, row: 0 }, [])]
        if (prop === 'setCursor' && args.length === 2) {
          return [this.mk('lcd_i2c', { ...base, mode: 'cursor', column: this.toField(args[0]!).value, row: this.toField(args[1]!).value }, [])]
        }
        if (prop === 'print' && args.length === 1) {
          const message = this.reconstructSerialMessage(args[0]!) ?? this.toField(args[0]!).value
          return [this.mk('lcd_i2c', { ...base, mode: 'print', message }, [])]
        }
        throw new Untranslatable('appel LCD non supporté')
      }
      if (object?.className === 'LedControl') {
        if (['shutdown', 'clearDisplay'].includes(prop)) return [] // Colle générée dans setup().
        if (prop === 'setIntensity') return [] // Repris par le motif matrice LED.
        throw new Untranslatable('appel LedControl non supporté')
      }
      if (obj.name.startsWith('servoPin') || obj.name.startsWith('servoBlock_')) {
        if (prop === 'attach') {
          if (args.length === 1) {
            const pin = this.resolvePin(args[0]!)
            const known = this.objects.get(obj.name)
            if (known) known.pin = pin
            else this.objects.set(obj.name, { className: 'Servo', pin })
          }
          return []
        }
        if (prop === 'write' && args.length === 1) {
          const known = this.objects.get(obj.name)
          const pin = known?.pin ?? (obj.name.startsWith('servoPin') ? Number(obj.name.slice('servoPin'.length)) : undefined)
          if (pin === undefined) throw new Untranslatable('servo sans attach() préalable')
          return [this.mk('servo_write', { pin, angle: this.toField(args[0]!).value }, [])]
        }
        throw new Untranslatable('appel Servo non supporté')
      }
      throw new Untranslatable('bibliothèque tierce')
    }
    throw new Untranslatable('appel de méthode non supporté')
  }

  /** Avertit quand une broche littérale est hors des options de la palette (valeur conservée). */
  private warnOffOption(key: string, field: string, value: FieldValue, line: number): void {
    const options = PIN_FIELD_OPTIONS[key]
    if (options && typeof value === 'number' && !options.includes(value)) {
      this.warn(line, `Broche ${value} hors des options proposées pour ${key} (conservée).`)
    }
    void field
  }

  /**
   * Reconstruit le message d'un `Serial.print` / `lcd.print` : littéral,
   * concaténation de `String(…)` (dont `String(analogRead(A0))` → `{A0}`).
   * Retourne null si le message est une expression ordinaire.
   */
  private reconstructSerialMessage(expr: Expr): string | null {
    if (expr.kind === 'lit' && typeof expr.value === 'string') return expr.value
    if (expr.kind === 'call' && expr.callee.kind === 'ident' && expr.callee.name === 'String' && expr.args.length === 1) {
      const inner = expr.args[0]!
      if (inner.kind === 'lit' && typeof inner.value === 'string') return inner.value
      if (inner.kind === 'call' && inner.callee.kind === 'ident' && inner.callee.name === 'analogRead') {
        const pin = inner.args[0]
        if (pin?.kind === 'ident' && pin.name === 'A0') return '{A0}'
      }
      return null
    }
    if (expr.kind === 'binary' && expr.op === '+') {
      const left = this.reconstructSerialMessage(expr.left)
      const right = this.reconstructSerialMessage(expr.right)
      return left !== null && right !== null ? left + right : null
    }
    return null
  }

  /* ---------------- structures de contrôle ---------------- */

  /** Champs `left` / `operator` / `right` d'un bloc `if` / `else_if`. */
  private conditionToIfFields(cond: Expr): { left: FieldValue; operator: string; right: FieldValue } {
    if (cond.kind === 'binary' && ['==', '!=', '>', '>=', '<', '<='].includes(cond.op)) {
      const { left, right } = cond
      // `Serial.available() > 0` → lecture série disponible.
      if (left.kind === 'call' && left.callee.kind === 'member' && left.callee.obj.kind === 'ident' &&
        left.callee.obj.name === 'Serial' && left.callee.prop === 'available' &&
        right.kind === 'lit' && right.value === 0 && cond.op === '>') {
        return { left: { kind: 'builtin', key: 'serial_read', args: { mode: 'available' } }, operator: '==', right: 1 }
      }
      // `digitalRead(b) == LOW/HIGH` → lecture inversée ou normale.
      if (left.kind === 'call' && left.callee.kind === 'ident' && left.callee.name === 'digitalRead' && left.args.length === 1) {
        const low = (right.kind === 'ident' && right.name === 'LOW') || (right.kind === 'lit' && right.value === 0)
        const high = (right.kind === 'ident' && right.name === 'HIGH') || (right.kind === 'lit' && right.value === 1)
        if ((low || high) && (cond.op === '==' || cond.op === '!=')) {
          const pin = this.resolveBuiltinPin(left.args[0]!, false)
          const inverse = low ? cond.op === '==' : cond.op === '!='
          return { left: { kind: 'builtin', key: 'digital_read', args: { pin, mode: inverse ? 'inverse' : 'normal' } }, operator: '==', right: 1 }
        }
      }
      // `millis() - t > 300` → temps écoulé.
      if (left.kind === 'binary' && left.op === '-' && left.left.kind === 'call' &&
        left.left.callee.kind === 'ident' && (left.left.callee.name === 'millis' || left.left.callee.name === 'micros')) {
        const from = this.toField(left.right)
        const key: BuiltinKey = left.left.callee.name === 'millis' ? 'time_millis' : 'time_micros'
        return { left: { kind: 'builtin', key, args: { mode: 'elapsed', from: from.value } }, operator: cond.op, right: this.toField(right).value }
      }
      const l = this.toField(left)
      const r = this.toField(right)
      this.commonNumericType(left, right, l.type, r.type)
      return { left: l.value, operator: cond.op, right: r.value }
    }
    const field = this.toField(cond)
    if (field.type === 'string' || field.type === null) throw new Untranslatable('type incompatible')
    return field.type === 'bool'
      ? { left: field.value, operator: '==', right: 1 }
      : { left: field.value, operator: '!=', right: 0 }
  }

  private translateIf(stmt: Extract<Stmt, { kind: 'if' }>, parent: Block): Block[] {
    const out: Block[] = []
    const fields = this.conditionToIfFields(stmt.cond)
    const ifBlock = this.mk('if', { ...fields }, [])
    ifBlock.parentId = parent.id
    ifBlock.children = this.translateList(stmt.thenBody, ifBlock)
    out.push(ifBlock)
    for (const elif of stmt.elseIfs) {
      const elifFields = this.conditionToIfFields(elif.cond)
      const elifBlock = this.mk('else_if', { ...elifFields }, [])
      elifBlock.parentId = parent.id
      elifBlock.children = this.translateList(elif.body, elifBlock)
      out.push(elifBlock)
    }
    if (stmt.elseBody) {
      const elseBlock = this.mk('else', {}, [])
      elseBlock.parentId = parent.id
      elseBlock.children = this.translateList(stmt.elseBody, elseBlock)
      out.push(elseBlock)
    }
    return out
  }

  private translateFor(
    stmt: Extract<Stmt, { kind: 'for' }>,
    parent: Block,
    forced?: { mode: string; stepField: number },
  ): Block {
    const line = stmt.line
    let start: { value: FieldValue; type: ParameterDataType | 'string' | null } | null = null
    let counterName: string | null = null
    if (stmt.init) {
      if (stmt.init.kind === 'decl') {
        counterName = stmt.init.name
        if (stmt.init.init) start = this.toField(stmt.init.init)
        else start = { value: 0, type: 'int' }
      } else if (stmt.init.kind === 'expr' && stmt.init.expr.kind === 'assign' && stmt.init.expr.target.kind === 'ident') {
        counterName = stmt.init.expr.target.name
        start = this.toField(stmt.init.expr.value)
      } else {
        throw new Untranslatable('initialisation de boucle for non supportée')
      }
    }
    if (!counterName || !start) throw new Untranslatable('boucle for sans compteur')
    if (!stmt.cond || stmt.cond.kind !== 'binary' || !['<', '<=', '>', '>='].includes(stmt.cond.op) ||
      stmt.cond.left.kind !== 'ident' || this.cleanName(stmt.cond.left.name, line) !== this.cleanName(counterName, line)) {
      throw new Untranslatable('condition de boucle for non canonique')
    }
    const op = stmt.cond.op
    let end = this.toField(stmt.cond.right)
    if (end.type === 'string' || end.type === null) throw new Untranslatable('type incompatible')
    // `i <= fin` littérale → `i < fin + 1` (le générateur n'émet que `<` et `>`).
    if ((op === '<=' || op === '>=') && typeof end.value === 'number') {
      end = { value: end.value + (op === '<=' ? 1 : -1), type: end.type }
    } else if (op === '<=' || op === '>=') {
      throw new Untranslatable('borne de boucle for non littérale')
    }
    let step = 1
    let decreasing = op === '>' || op === '>='
    if (stmt.update) {
      const update = stmt.update
      if (update.kind === 'postfix' && update.expr.kind === 'ident') step = update.op === '++' ? 1 : -1
      else if (update.kind === 'unary' && (update.op === '++' || update.op === '--') && update.expr.kind === 'ident') {
        step = update.op === '++' ? 1 : -1
      } else if (update.kind === 'assign' && update.target.kind === 'ident' && (update.op === '+=' || update.op === '-=')) {
        const amount = this.toField(update.value)
        if (typeof amount.value !== 'number') throw new Untranslatable('pas de boucle for non littéral')
        step = update.op === '+=' ? amount.value : -amount.value
      } else {
        throw new Untranslatable('mise à jour de boucle for non canonique')
      }
    }
    if (step === 0) throw new Untranslatable('pas de boucle for nul')
    if (!Number.isInteger(step)) throw new Untranslatable('pas de boucle for non entier')
    // Un pas de signe contraire à la condition (boucle infinie ou jamais
    // exécutée selon le sens) n'a pas d'équivalent fidèle en bloc `for_loop`.
    if ((op === '<' || op === '<=') && step < 0) throw new Untranslatable('pas de boucle for incompatible avec la condition')
    if ((op === '>' || op === '>=') && step > 0) throw new Untranslatable('pas de boucle for incompatible avec la condition')
    if (step < 0) decreasing = true
    // Le générateur émet le pas signé en mode personnalisé et `-abs(pas)` en
    // mode décroissant : une boucle descendante à pas > 1 devient donc
    // `decroissant` (pas positif), jamais `personnalise` à pas positif, qui
    // régénérerait une boucle ascendante jamais exécutée.
    const mode = forced?.mode ?? (Math.abs(step) === 1 || decreasing
      ? (decreasing ? 'decroissant' : 'croissant')
      : 'personnalise')
    const stepField = forced?.stepField ?? (mode === 'personnalise' ? step : Math.abs(step))
    const block = this.mk('for_loop', { start: start.value, end: end.value, step: stepField, mode }, [])
    block.parentId = parent.id
    this.loopStack.push({ counterName, loopId: block.id })
    try {
      block.children = this.translateList(stmt.body, block)
    } finally {
      this.loopStack.pop()
    }
    return block
  }

  private translateWhile(stmt: Extract<Stmt, { kind: 'while' }>, parent: Block): Block {
    if (stmt.doWhile) this.warn(stmt.line, 'Boucle do … while traduite (le générateur émet la même forme).')
    const condition = this.toField(stmt.cond)
    if (condition.type === 'string' || condition.type === null) throw new Untranslatable('type incompatible')
    const block = this.mk('while_loop', { mode: stmt.doWhile ? 'do_while' : 'while', condition: condition.value }, [])
    block.parentId = parent.id
    this.loopStack.push({ counterName: null, loopId: block.id })
    try {
      block.children = this.translateList(stmt.body, block)
    } finally {
      this.loopStack.pop()
    }
    return block
  }

  /**
   * Vrai si un `break` est imbriqué dans un `if` du corps (hors boucle ou
   * switch imbriqué). Un bloc nu est inconditionnel : il est remonté dans le
   * parent et ne rend pas un `break` conditionnel — le générateur émet
   * `case n: { ... break; }`, qui doit se réimporter.
   */
  private hasNestedBreak(stmts: Stmt[], nested = false): boolean {
    for (const stmt of stmts) {
      if (stmt.kind === 'break' && nested) return true
      if (stmt.kind === 'if') {
        if (this.hasNestedBreak(stmt.thenBody, true)) return true
        if (stmt.elseIfs.some(elif => this.hasNestedBreak(elif.body, true))) return true
        if (stmt.elseBody && this.hasNestedBreak(stmt.elseBody, true)) return true
      } else if (stmt.kind === 'block') {
        if (this.hasNestedBreak(stmt.body, nested)) return true
      }
    }
    return false
  }

  /**
   * Corps de branche normalisé : les blocs nus de premier niveau sont
   * remontés (accolades émises par le générateur, `case n: { ... break; }`),
   * sauf le motif de boucle `for` générée, reconnu tel quel par
   * `tryGeneratedFor`. Sans cela, le `break` entre accolades échapperait à
   * la détection du fall-through.
   */
  private flattenCaseBody(stmts: Stmt[]): Stmt[] {
    return stmts.flatMap(stmt => {
      if (stmt.kind !== 'block') return [stmt]
      const first = stmt.body[0]
      if (stmt.body.length === 2 && first?.kind === 'decl' && first.name.startsWith('ab_step_')) return [stmt]
      return this.flattenCaseBody(stmt.body)
    })
  }

  private translateSwitch(stmt: Extract<Stmt, { kind: 'switch' }>, parent: Block): Block {
    const value = this.toField(stmt.value)
    if (value.type === 'string' || value.type === null) throw new Untranslatable('type incompatible')
    // Corps normalisés : les accolades de branche émises par le générateur
    // (`case n: { ... break; }`) sont remontées avant toute détection.
    const cases = stmt.cases.map(branch => ({ value: branch.value, body: this.flattenCaseBody(branch.body) }))
    // Un `break` conditionnel (dans un `if`) n'a pas d'équivalent dans le
    // modèle de branches : le signaler plutôt que le perdre silencieusement.
    if (cases.some(branch => this.hasNestedBreak(branch.body))) {
      throw new Untranslatable('switch avec break conditionnel non supporté')
    }
    const block = this.mk('switch_control', { value: value.value }, [])
    block.parentId = parent.id
    // Corps propre de chaque branche (sans le `break` final, émis par le
    // générateur) et détection du fall-through : une branche sans `break`,
    // `return` ni `continue` au premier niveau enchaîne sur la suivante,
    // y compris les étiquettes groupées à corps vide.
    const ownBodies: Stmt[][] = []
    const fallsThrough: boolean[] = []
    cases.forEach((branch, index) => {
      const body = [...branch.body]
      const breakIndex = body.findIndex(inner => inner.kind === 'break')
      if (breakIndex >= 0 && breakIndex < body.length - 1) {
        this.warn(branch.body[breakIndex]!.line, 'Instructions après `break` dans un `case` ignorées (code mort).')
        body.length = breakIndex
      } else if (breakIndex === body.length - 1 && breakIndex >= 0) {
        body.length = breakIndex
      }
      ownBodies.push(body)
      const exits = branch.body.some(inner => inner.kind === 'break' || inner.kind === 'return' || inner.kind === 'continue')
      fallsThrough.push(index < cases.length - 1 && !exits)
    })
    const hasFallThrough = fallsThrough.some(Boolean)
    // Corps effectif : corps propre + corps effectif de la branche suivante
    // en cas de fall-through (le générateur ajoute `break` à chaque branche,
    // la sémantique est donc préservée par duplication).
    const inheritedBodies: Stmt[][] = cases.map(() => [])
    for (let index = cases.length - 2; index >= 0; index--) {
      if (fallsThrough[index]) {
        inheritedBodies[index] = [...ownBodies[index + 1]!, ...inheritedBodies[index + 1]!]
      }
    }
    const warningsBefore = this.warnings.length
    const untranslatedBefore = this.untranslated.length
    this.switchLoopDepths.push(this.loopStack.length)
    try {
      cases.forEach((branch, index) => {
        const branchBlock = this.mk('switch_branch', branch.value === null
          ? { mode: 'default', value: 0 }
          : { mode: 'case', value: this.resolveLiteralNumber(branch.value) }, [])
        branchBlock.parentId = block.id
        if (!hasFallThrough) {
          branchBlock.children = this.translateList(ownBodies[index]!, branchBlock)
        } else {
          // Les corps dupliqués redéclarent les mêmes symboles : registre
          // restauré entre branches, en ne conservant que les déclarations
          // du corps propre (visibles par les branches suivantes, comme en C++).
          const symbolsBefore = new Map(this.symbols)
          const literalsBefore = new Map(this.constLiterals)
          const own = this.translateList(ownBodies[index]!, branchBlock)
          const ownSymbols = [...this.symbols].filter(([name]) => !symbolsBefore.has(name))
          const ownLiterals = [...this.constLiterals].filter(([name]) => !literalsBefore.has(name))
          const inherited = this.translateList(inheritedBodies[index]!, branchBlock)
          branchBlock.children = [...own, ...inherited]
          this.symbols.clear()
          for (const [name, info] of symbolsBefore) this.symbols.set(name, info)
          for (const [name, info] of ownSymbols) this.symbols.set(name, info)
          this.constLiterals.clear()
          for (const [name, literal] of literalsBefore) this.constLiterals.set(name, literal)
          for (const [name, literal] of ownLiterals) this.constLiterals.set(name, literal)
        }
        block.children.push(branchBlock)
      })
    } finally {
      this.switchLoopDepths.pop()
    }
    if (hasFallThrough) {
      // La duplication peut répéter avertissements et lignes non traduisibles.
      const dedupe = <T,>(entries: T[], key: (entry: T) => string): T[] => {
        const seen = new Set<string>()
        return entries.filter(entry => {
          const id = key(entry)
          if (seen.has(id)) return false
          seen.add(id)
          return true
        })
      }
      this.warnings.splice(warningsBefore, this.warnings.length - warningsBefore,
        ...dedupe(this.warnings.slice(warningsBefore), entry => `${entry.line}:${entry.message}`))
      this.untranslated.splice(untranslatedBefore, this.untranslated.length - untranslatedBefore,
        ...dedupe(this.untranslated.slice(untranslatedBefore), entry => `${entry.line}:${entry.reason}`))
    }
    return block
  }

  /** Valeur numérique littérale d'une expression (constantes repliées). */
  private resolveLiteralNumber(expr: Expr): number {
    const field = this.toField(expr)
    if (typeof field.value === 'number') return field.value
    if (isFieldReference(field.value)) {
      const literal = this.findConstantLiteral(field.value.name)
      if (literal !== undefined) return literal
      const define = this.defines.get(field.value.name)
      if (define && typeof define.value === 'number') return define.value
    }
    throw new Untranslatable('valeur non littérale')
  }

  /**
   * Bloc généré d'une boucle `for` : `{ const long ab_step_X = …; if (ab_step_X != 0) { for (…) { … } } }`.
   * Retourne le bloc `for_loop` reconstruit, ou null si le motif ne correspond pas.
   */
  private tryGeneratedFor(stmt: Stmt, parent: Block): Block | null {
    if (stmt.kind !== 'block' || stmt.body.length !== 2) return null
    const [stepDecl, ifStmt] = stmt.body
    if (!stepDecl || stepDecl.kind !== 'decl' || !stepDecl.name.startsWith('ab_step_') || !stepDecl.init) return null
    if (!ifStmt || ifStmt.kind !== 'if' || ifStmt.thenBody.length !== 1) return null
    const forStmt = ifStmt.thenBody[0]
    if (!forStmt || forStmt.kind !== 'for') return null
    const form = this.extractGeneratedStepForm(stepDecl.init)
    if (!form) return null
    const fake: Extract<Stmt, { kind: 'for' }> = { ...forStmt }
    // Direction conditionnelle du mode personnalisé :
    // `(ab_step_X > 0 ? i < (fin) : i > (fin))` — on garde la branche du signe du pas.
    if (fake.cond?.kind === 'ternary') {
      const { cond, whenTrue, whenFalse } = fake.cond
      const shapeOk = cond.kind === 'binary' && cond.op === '>' &&
        cond.left.kind === 'ident' && cond.left.name === stepDecl.name &&
        whenTrue.kind === 'binary' && whenTrue.op === '<' &&
        whenFalse.kind === 'binary' && whenFalse.op === '>'
      if (!shapeOk) return null
      fake.cond = form.signedStep > 0 ? whenTrue : whenFalse
    }
    // Réécrit la mise à jour (`i += ab_step_X`) avec le pas signé extrait.
    const counterName = forStmt.init?.kind === 'decl' ? forStmt.init.name
      : forStmt.init?.kind === 'expr' && forStmt.init.expr.kind === 'assign' && forStmt.init.expr.target.kind === 'ident'
        ? forStmt.init.expr.target.name : 'i'
    fake.update = { kind: 'assign', target: { kind: 'ident', name: counterName, line: stmt.line }, op: form.signedStep > 0 ? '+=' : '-=', value: { kind: 'lit', value: Math.abs(form.signedStep), dataType: 'int', line: stmt.line }, line: stmt.line }
    try {
      return this.translateFor(fake, parent, { mode: form.mode, stepField: form.stepField })
    } catch {
      return null
    }
  }

  /** Valeur d'un littéral numérique éventuellement signé ou converti, sinon null. */
  private numericLiteral(expr: Expr): number | null {
    if (expr.kind === 'lit' && typeof expr.value === 'number') return expr.value
    if (expr.kind === 'cast') return this.numericLiteral(expr.expr)
    if (expr.kind === 'unary' && expr.op === '-') {
      const inner = this.numericLiteral(expr.expr)
      return inner === null ? null : -inner
    }
    if (expr.kind === 'unary' && expr.op === '+') return this.numericLiteral(expr.expr)
    return null
  }

  /**
   * Forme du pas émis par le générateur : `abs((long)(n))` (croissant),
   * `-abs((long)(n))` (décroissant), `(long)(n)` signé (personnalisé),
   * ou littéral nu (personnalisé, forme des anciens sketches).
   */
  private extractGeneratedStepForm(expr: Expr): { mode: string; stepField: number; signedStep: number } | null {
    const absArgument = (candidate: Expr): number | null =>
      candidate.kind === 'call' && candidate.callee.kind === 'ident' && candidate.callee.name === 'abs' && candidate.args.length === 1
        ? this.numericLiteral(candidate.args[0]!)
        : null
    if (expr.kind === 'unary' && expr.op === '-') {
      const inner = absArgument(expr.expr)
      if (inner !== null) return { mode: 'decroissant', stepField: Math.abs(inner), signedStep: -Math.abs(inner) }
    }
    const absValue = absArgument(expr)
    if (absValue !== null) return { mode: 'croissant', stepField: Math.abs(absValue), signedStep: Math.abs(absValue) }
    const literal = this.numericLiteral(expr)
    if (literal !== null) return { mode: 'personnalise', stepField: literal, signedStep: literal }
    return null
  }

  /**
   * Motif généré de la matrice LED : `lc.setIntensity(0, b);` suivi d'une
   * boucle `for (row…)` appelant `lc.setRow(0, row, motif[row])`.
   */
  private tryTranslateMatrixPattern(stmts: Stmt[], index: number, parent: Block): { block: Block; consumed: number } | null {
    const first = stmts[index]!
    const second = stmts[index + 1]
    if (first.kind !== 'expr' || first.expr.kind !== 'call') return null
    const call = first.expr
    if (call.callee.kind !== 'member' || call.callee.obj.kind !== 'ident' || call.callee.obj.name !== 'lc' || call.callee.prop !== 'setIntensity') return null
    if (call.args.length !== 2) return null
    if (!second || second.kind !== 'for' || second.body.length !== 1) return null
    const inner = second.body[0]!
    if (inner.kind !== 'expr' || inner.expr.kind !== 'call') return null
    const rowCall = inner.expr
    if (rowCall.callee.kind !== 'member' || rowCall.callee.prop !== 'setRow' || rowCall.args.length !== 3) return null
    const patternArg = rowCall.args[2]!
    if (patternArg.kind !== 'index' || patternArg.base.kind !== 'ident') return null
    const arrayName = patternArg.base.name
    const match = /^matrix_(.+)_(\d+)$/.exec(arrayName)
    if (!match) return null
    const rawPattern = match[1]!
    // Le générateur replie les accents dans les identifiants C++ (`Flèche` → `Fleche`) : on retrouve le vrai nom.
    const folded = rawPattern.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const presetName = Object.keys(matrixPatterns).find(key => key.normalize('NFD').replace(/[\u0300-\u036f]/g, '') === folded)
    const brightness = this.toField(call.args[1]!).value
    if (presetName === 'Selection' || rawPattern === 'Selection') {
      const block = this.mk('matrix_draw', { pattern: this.toField(patternArg.index).value, brightness }, [])
      block.parentId = parent.id
      return { block, consumed: 2 }
    }
    const rows = this.matrixArrays.get(arrayName)
    const presetRows = presetName ? this.gridToRows(matrixPatterns[presetName]!) : null
    if (presetName && (!rows || rows.every((row, index) => row === presetRows![index]))) {
      const block = this.mk('matrix_draw', { pattern: presetName, brightness }, [])
      block.parentId = parent.id
      return { block, consumed: 2 }
    }
    if (!rows) {
      // Motif inconnu sans tableau décodable : ne pas retomber silencieusement
      // sur le motif vide, laisser la traduction ordinaire signaler les lignes.
      throw new Untranslatable('motif de matrice inconnu')
    }
    // Grille personnalisée : le tableau de bytes est décodé en grille 8×8.
    if (typeof brightness === 'number' && brightness !== 8) {
      this.warn(first.line, `Luminosité ${brightness} non reprise pour la matrice personnalisée « ${rawPattern} » (le générateur la fixe à 8).`)
    }
    const grid = rows.flatMap(row => Array.from({ length: 8 }, (_, column) => (row >> (7 - column)) & 1))
    const block = this.mk('matrix_custom', { name: rawPattern, grid }, [])
    block.parentId = parent.id
    return { block, consumed: 2 }
  }

  /** Convertit une grille 64 pixels en 8 octets (bit de poids fort = pixel de gauche). */
  private gridToRows(grid: number[]): number[] {
    return Array.from({ length: 8 }, (_, row) =>
      grid.slice(row * 8, row * 8 + 8).reduce((byte, pixel) => (byte << 1) | (pixel === 1 ? 1 : 0), 0))
  }
}

/* ------------------------------------------------------------------ */
/* Point d'entrée                                                      */
/* ------------------------------------------------------------------ */

/**
 * Analyse un sketch `.ino` et reconstruit un arbre de blocs.
 * Ne lève jamais : les échecs bloquants sont rapportés dans `error`.
 */
export function parseIno(source: string): InoImportResult {
  const empty: InoImportResult = { blocks: [], translatedCount: 0, untranslated: [], warnings: [], libraries: [], info: [] }
  if (source.length > INO_MAX_SIZE_BYTES) {
    return { ...empty, error: `Fichier trop volumineux (maximum ${INO_MAX_SIZE_LABEL}).` }
  }
  const lines = source.split('\n')
  const libraries: string[] = []
  const defines = new Map<string, { type: ParameterDataType; value: FieldValue; unsupported?: boolean }>()
  const untranslated: InoImportUntranslated[] = []
  const warnings: InoImportWarning[] = []
  const codeParts: string[] = []
  const lineMap: number[] = []
  lines.forEach((rawLine, index) => {
    const lineNo = index + 1
    const trimmed = rawLine.trim()
    if (!trimmed.startsWith('#')) {
      codeParts.push(rawLine)
      lineMap.push(lineNo)
      return
    }
    const include = /^#include\s*[<"]([^>"]+)[>"]/.exec(trimmed)
    if (include) {
      const header = include[1]!
      if (!libraries.includes(header)) libraries.push(header)
      if (!KNOWN_HEADERS.has(header)) {
        warnings.push({ line: lineNo, message: `Bibliothèque tierce « ${header} » : ses appels ne sont pas traduisibles.` })
      }
      return
    }
    const define = /^#define\s+([A-Za-z_][A-Za-z0-9_]*)(?:\(([^)]*)\))?\s*(.*)$/.exec(trimmed)
    if (define) {
      const [, name, params, value] = define as unknown as [string, string, string | undefined, string]
      if (params !== undefined) {
        untranslated.push({ line: lineNo, source: trimmed, reason: 'macro fonction non supportée' })
        return
      }
      const literal = (value ?? '').trim()
      if (!literal) { defines.set(name, { type: 'int', value: 1 }); return }
      if (/^-?\d+$/.test(literal)) {
        const parsed = parseNumberLiteral(literal)
        defines.set(name, { type: parsed.type, value: parsed.value })
      } else if (/^-?\d*\.\d+f?$/.test(literal)) {
        defines.set(name, { type: 'float', value: Number(literal.replace(/f$/i, '')) })
      } else if (/^".*"$/.test(literal)) {
        defines.set(name, { type: 'int', value: 0, unsupported: true })
        untranslated.push({ line: lineNo, source: trimmed, reason: 'macro chaîne non supportée' })
      } else if (literal === 'true' || literal === 'false') {
        defines.set(name, { type: 'bool', value: literal === 'true' ? 1 : 0 })
      } else {
        untranslated.push({ line: lineNo, source: trimmed, reason: 'macro non traduisible' })
      }
      return
    }
    if (/^#(ifdef|ifndef|if|else|elif|endif|pragma|error|warning)\b/.test(trimmed)) {
      untranslated.push({ line: lineNo, source: trimmed, reason: 'directive préprocesseur non supportée' })
      return
    }
    untranslated.push({ line: lineNo, source: trimmed, reason: 'directive préprocesseur non supportée' })
  })
  const tokens = tokenizeIno(codeParts.join('\n'), lineMap)
  const parser = new Parser(tokens)
  const items = parser.parseTopLevel()
  const importer = new Importer(lines, libraries, defines, untranslated, warnings)
  return importer.run(items)
}

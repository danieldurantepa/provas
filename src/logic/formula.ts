// D23–24. A árvore preserva aridade, repetição e agrupamentos significativos.
export type Formula = { op: string; args: Formula[] }
export type Parsed = { tree?: Formula; error?: string }
const subs = '₀₁₂₃₄₅₆₇₈₉'
const closers: Record<string, string> = { '(': ')', '[': ']', '{': '}' }
export function indices(s: string) {
  return s.replace(/[A-Z][0-9₀-₉]+/gu, (m) => m.replace(/[0-9]/g, (x) => subs[Number(x)]))
}
// D50.6. Convenções de entrada, separadas do analisador e do formato em disco.
export const shortcuts = { n: '¬', e: '∧', o: '∨', i: '→', b: '↔', a: '⊥' } as const
export function formulaInput(text: string) {
  return indices(
    text
      .replace(
        /\*([neoiba])/gi,
        (_, key: string) => shortcuts[key.toLowerCase() as keyof typeof shortcuts],
      )
      // D52.1 e D52.4. Primeiro resolver os atalhos. Um bicondicional
      // copiado como emoji também vira um único símbolo lógico.
      .toUpperCase()
      .replace(/↔[\uFE0E\uFE0F]+/gu, '↔')
      .replaceAll('<->', '↔')
      .replaceAll('->', '→')
      .replace(/([∧∨→↔])/gu, ' $1 ')
      .replace(/[ \t\u00a0]+/gu, ' ')
      .replace(/¬ /gu, '¬'),
  )
}
// Converter também na paleta. Calcular o cursor pelo prefixo preserva
// a seleção no meio da fórmula, inclusive ao colar em várias premissas.
export function editInput(raw: string, end: number, before = '') {
  const text = formulaInput(raw)
  let caret = formulaInput(raw.slice(0, end)).length
  // A tecla de apagar deve conseguir atravessar o espaço obrigatório.
  if (raw.length < before.length && text === before) caret = end
  return { text, caret: Math.min(text.length, caret) }
}
export function insertAt(source: string, start: number, end: number, symbol: string) {
  return editInput(source.slice(0, start) + symbol + source.slice(end), start + symbol.length)
}
export const implies = (a: Formula, b: Formula): Formula => ({ op: '→', args: [a, b] })
export function format(a: Formula, child = false): string {
  if (!a.args.length) return a.op
  if (a.op === '¬') return '¬' + format(a.args[0], true)
  const s = a.args.map((c) => format(c, true)).join(' ' + a.op + ' ')
  return child ? '(' + s + ')' : s
}
export function equal(a?: Formula, b?: Formula): boolean {
  return (
    !!a &&
    !!b &&
    a.op === b.op &&
    a.args.length === b.args.length &&
    a.args.every((c, i) => equal(c, b.args[i]))
  )
}
export function parse(text: string): Parsed {
  if (!text.trim()) return {}
  const t = indices(text).match(/[A-Z][₀-₉]*|[^\s]/gu) || []
  let i = 0
  function fail(message: string): never {
    throw Error(message)
  }
  function atom(depth: number): Formula {
    if (depth > 200) fail('Expressão com mais de 200 níveis de aninhamento.')
    const op = t[i++]
    if (!op) fail('Falta uma fórmula no fim da expressão.')
    if (/^[A-Z]|^⊥$/u.test(op)) return { op, args: [] }
    if (op === '¬') return { op, args: [atom(depth + 1)] }
    if (closers[op]) {
      const inside = group(depth + 1)
      if (t[i++] !== closers[op]) fail('Feche ' + op + ' com ' + closers[op] + '.')
      return inside
    }
    if ('∧∨→↔)]}'.includes(op)) fail('Falta uma fórmula antes de ' + op + '.')
    fail('Símbolo inesperado “' + op + '”. Use letras de A a Z, com índice numérico opcional.')
  }
  function group(depth: number): Formula {
    const args = [atom(depth)]
    let op = ''
    while (i < t.length && !')]}'.includes(t[i])) {
      const next = t[i++]
      if (!'∧∨→↔'.includes(next)) fail('Falta um conectivo antes de ' + next + '.')
      if (op && (next !== op || !'∧∨'.includes(op)))
        fail(
          'Indique o agrupamento com parênteses. Não há precedência implícita entre esses conectivos.',
        )
      op = next
      args.push(atom(depth))
    }
    return op ? { op, args } : args[0]
  }
  try {
    const tree = group(0)
    if (i < t.length) fail('Fechamento sem abertura correspondente: ' + t[i] + '.')
    return { tree }
  } catch (e) {
    return { error: (e as Error).message }
  }
}
